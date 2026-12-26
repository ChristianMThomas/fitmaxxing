import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { cloudSaves } from '../src/game/cloud.ts';
import * as g from '../src/game/engine.ts';
import { type Cloud, keepCloud, keepPhone, type Phone, type Remote, same, sync, type SyncResult } from '../src/game/sync.ts';

const ME = 'me';
const game = (p: Partial<g.State> = {}): g.State => ({ ...g.newGame('2026-12-26'), phase: 'app', cycle: 1, ...p });
const phone = (state: g.State, revision?: number, changed = false): Phone =>
  ({ state, changed, link: revision === undefined ? null : { user: ME, revision } });

/** Behaves like the saves table. `before` runs ahead of a write, to act as another phone. */
function account(start: Cloud | null, before?: (set: (c: Cloud) => void) => void) {
  let row = start, writes = 0;
  const remote: Remote = {
    read: async () => structuredClone(row),
    create: async (state) => (row ? null : (row = { state, revision: 1 })),
    write: async (state, revision) => {
      before?.((c) => { row = c; });
      if (row?.revision !== revision) return null;
      writes++;
      return (row = { state, revision: revision + 1 });
    },
  };
  return { remote, get row() { return row; }, get writes() { return writes; } };
}
const finished = (r: SyncResult) => { assert.equal(r.kind, 'done'); return r as Extract<SyncResult, { kind: 'done' }>; };

test('a guest who logs in to a new account keeps their progress', async () => {
  const a = account(null), r = finished(await sync(phone(game({ xp: 50 })), ME, a.remote));
  assert.equal(a.row?.state.xp, 50);
  assert.deepEqual(r.link, { user: ME, revision: 1 });
});

test('a fresh phone takes the account\'s progress', async () => {
  const a = account({ state: game({ xp: 500 }), revision: 7 });
  const r = finished(await sync(phone(g.newGame('2026-12-26')), ME, a.remote));
  assert.equal(r.state.xp, 500);
  assert.equal(a.writes, 0);
});

test('logging in with progress on both sides asks, and changes nothing yet', async () => {
  const a = account({ state: game({ xp: 500 }), revision: 7 });
  const r = await sync(phone(game({ xp: 50 })), ME, a.remote);
  assert.equal(r.kind, 'choose');
  assert.equal(a.writes, 0);
});

test('a phone last used by someone else asks too', async () => {
  const a = account({ state: game({ xp: 500 }), revision: 7 });
  const r = await sync({ state: game({ xp: 50 }), changed: true, link: { user: 'someone else', revision: 7 } }, ME, a.remote);
  assert.equal(r.kind, 'choose');
});

test('changes upload when no other phone has saved', async () => {
  const a = account({ state: game({ xp: 10 }), revision: 3 });
  const r = finished(await sync(phone(game({ xp: 20 }), 3, true), ME, a.remote));
  assert.equal(a.row?.state.xp, 20);
  assert.equal(r.link.revision, 4);
});

test('an unused phone takes newer progress without asking, even after days pass', async () => {
  const a = account({ state: game({ xp: 90, today: '2026-12-29' }), revision: 5 });
  const idle = g.catchUp(game({ xp: 10 }), '2026-12-29');
  const r = finished(await sync(phone(idle, 3), ME, a.remote));
  assert.equal(r.state.xp, 90);
  assert.equal(a.writes, 0);
});

test('two phones that both changed ask the player', async () => {
  const a = account({ state: game({ xp: 90 }), revision: 5 });
  assert.equal((await sync(phone(game({ xp: 20 }), 3, true), ME, a.remote)).kind, 'choose');
  assert.equal(a.row?.state.xp, 90);
});

test('another phone saving at the same moment is never overwritten', async () => {
  let once = true;
  const a = account({ state: game({ xp: 10 }), revision: 3 }, (set) => { if (once) { once = false; set({ state: game({ xp: 90 }), revision: 4 }); } });
  assert.equal((await sync(phone(game({ xp: 20 }), 3, true), ME, a.remote)).kind, 'choose');
  assert.equal(a.row?.state.xp, 90);
});

test('the player can keep either copy', async () => {
  const cloud = { state: game({ xp: 90 }), revision: 5 }, a = account(cloud);
  assert.equal(finished(keepCloud(cloud, ME)).state.xp, 90);
  const r = finished(await keepPhone(phone(game({ xp: 20 })), cloud, ME, a.remote));
  assert.equal(a.row?.state.xp, 20);
  assert.equal(r.link.revision, 6);
});

test('keeping the phone asks again if the account changed meanwhile', async () => {
  const a = account({ state: game({ xp: 120 }), revision: 6 });
  const r = await keepPhone(phone(game({ xp: 20 })), { state: game({ xp: 90 }), revision: 5 }, ME, a.remote);
  assert.equal(r.kind, 'choose');
  assert.equal(a.row?.state.xp, 120);
});

test('a save from a newer app version is left alone', async () => {
  const newer = { ...game(), version: 99 } as unknown as g.State, a = account({ state: newer, revision: 5 });
  assert.equal((await sync(phone(game(), 5, true), ME, a.remote)).kind, 'updateApp');
  assert.equal(a.writes, 0);
});

test('erasing progress reaches the account', async () => {
  const a = account({ state: game({ xp: 90 }), revision: 5 });
  finished(await sync(phone(g.newGame('2026-12-26'), 5, true), ME, a.remote));
  assert.equal(a.row?.state.phase, 'opening');
});

test('days missed while logged out still count after logging back in', async () => {
  const a = account({ state: game({ xp: 200, streak: 4 }), revision: 5 });
  const r = finished(await sync(phone(g.newGame('2026-12-30')), ME, a.remote));
  const back = g.catchUp(r.state, '2026-12-30');
  assert.equal(back.streak, 0);
  assert.ok(back.xp < 200);
  assert.ok(back.notice && back.notice.skipped > 0);
});

test('being offline fails without losing anything', async () => {
  const down = async () => { throw new Error('offline'); };
  await assert.rejects(sync(phone(game(), 3, true), ME, { read: down, create: down, write: down }), /offline/);
});

test('same ignores key order but not values', () => {
  assert.ok(same({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 }));
  assert.ok(!same({ a: 1 }, { a: 2 }));
  assert.ok(!same({ a: undefined }, { b: 1 }));
  assert.ok(!same({ a: null }, { a: {} }));
});

test('requests send only the state, and check the revision', async () => {
  const seen: { method: string; query: URLSearchParams; body: unknown }[] = [];
  let reply: [number, unknown] = [200, []];
  const db = createClient('https://test.invalid', 'key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (url, o) => {
      seen.push({ method: o?.method ?? 'GET', query: new URL(String(url)).searchParams, body: o?.body ? JSON.parse(String(o.body)) : null });
      return new Response(JSON.stringify(reply[1]), { status: reply[0], headers: { 'content-type': 'application/json' } });
    } },
  });
  const saves = cloudSaves(db, ME), state = game();
  assert.equal(await saves.read(), null);
  assert.equal(await saves.write(state, 3), null);
  const [, write] = seen;
  assert.equal(write.method, 'PATCH');
  assert.equal(write.query.get('revision'), 'eq.3');
  assert.equal(write.query.get('user_id'), `eq.${ME}`);
  assert.deepEqual(Object.keys(write.body as object), ['state']);
  reply = [409, { code: '23505', message: 'duplicate key' }];
  assert.equal(await saves.create(state), null);
  assert.deepEqual(Object.keys(seen[2].body as object), ['state']);
  reply = [401, { code: '42501', message: 'permission denied' }];
  await assert.rejects(async () => saves.write(state, 3), { code: '42501' });
});

test('a save from an older app version is brought up to date', async () => {
  const { physique, planDay, ...rest } = game({ xp: 500 }), { kind, jog, ...day } = rest.day;
  const old = { ...rest, version: 1, day: { ...day, sets: { '0:push-ups': 2 } } } as unknown as g.State;
  const r = finished(await sync(phone(g.newGame('2026-12-26')), ME, account({ state: old, revision: 7 }).remote));
  assert.deepEqual([r.state.version, r.state.physique, r.state.xp], [3, 'scholar-warrior', 500]);
  assert.equal(g.setsDone(r.state.day, 'scholar-warrior', 0, 'push-ups'), 2);
});
