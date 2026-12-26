import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Auth, type Disk, GAME_KEY, GameStore, META_KEY, type User } from '../src/game/account.ts';
import * as g from '../src/game/engine.ts';
import type { Cloud } from '../src/game/sync.ts';

const ANA: User = { id: 'ana', email: 'ana@example.com' }, BEN: User = { id: 'ben', email: null };
const game = (p: Partial<g.State> = {}): g.State => ({ ...g.newGame('2026-12-26'), phase: 'app', cycle: 1, ...p });

/** The accounts on the server, shared by every phone in a test. */
function server() {
  const rows = new Map<string, Cloud>();
  return { rows, down: false, during: null as (() => void) | null };
}
type Server = ReturnType<typeof server>;

async function phone(s: Server, o: { state?: g.State; files?: Map<string, string>; as?: User | null } = {}) {
  const files = o.files ?? new Map<string, string>(), clock = { today: '2026-12-26' };
  if (o.state) files.set(GAME_KEY, JSON.stringify(o.state));
  const session = { user: null as User | null, next: o.as === undefined ? ANA : o.as, end: () => {}, sheetFails: false };
  const disk: Disk = {
    getItem: async (k) => files.get(k) ?? null,
    multiSet: async (pairs) => { for (const [k, v] of pairs) files.set(k, v); },
  };
  const guard = () => { if (s.down) throw new Error('offline'); };
  const auth: Auth = {
    logIn: async () => { if (session.sheetFails) throw new Error('Apple failed'); return (session.user = session.next); },
    logOut: async () => { session.user = null; },
    onEnded: (call) => { session.end = call; return () => {}; },
    saves: (u) => ({
      read: async () => { guard(); const row = structuredClone(s.rows.get(u.id) ?? null); const f = s.during; s.during = null; f?.(); return row; },
      create: async (state) => { guard(); if (s.rows.has(u.id)) return null; const row = { state, revision: 1 }; s.rows.set(u.id, row); return row; },
      write: async (state, revision) => { guard(); if (s.rows.get(u.id)?.revision !== revision) return null; const row = { state, revision: revision + 1 }; s.rows.set(u.id, row); return row; },
    }),
  };
  const store = await GameStore.open(disk, auth, (n = 0) => g.addDays(clock.today, n));
  return { store, session, files, clock, xp: () => store.get().state.xp, earn: (xp: number) => store.update((x) => ({ ...x, xp })) };
}

test('a guest never touches the server', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 5 }) });
  p.earn(10);
  assert.equal(await p.store.syncNow(), false);
  assert.equal(s.rows.size, 0);
});

test('old saves from before accounts still open', async () => {
  const p = await phone(server(), { state: game({ xp: 77 }) });
  assert.equal(p.xp(), 77);
  assert.equal(p.store.get().user, null);
});

test('logging in uploads a guest\'s progress, and later changes follow', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  assert.equal(await p.store.logIn(), 'ok');
  assert.deepEqual(p.store.get().user, ANA);
  assert.equal(s.rows.get('ana')?.state.xp, 50);
  p.earn(60);
  assert.equal(p.store.get().changed, true);
  assert.equal(await p.store.syncNow(), true);
  assert.equal(s.rows.get('ana')?.state.xp, 60);
  assert.equal(p.store.get().changed, false);
});

test('a new phone gets the account\'s progress', async () => {
  const s = server();
  s.rows.set('ana', { state: game({ xp: 500, name: 'Ana' }), revision: 4 });
  const p = await phone(s);
  assert.equal(await p.store.logIn(), 'ok');
  assert.equal(p.xp(), 500);
  assert.equal(p.store.get().state.phase, 'app');
});

test('closing the Apple sheet or a failed login changes nothing', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }), as: null });
  assert.equal(await p.store.logIn(), 'cancelled');
  p.session.sheetFails = true;
  assert.equal(await p.store.logIn(), 'failed');
  assert.equal(p.store.get().user, null);
  assert.equal(p.xp(), 50);
  p.session.sheetFails = false;
  p.session.next = ANA;
  assert.equal(await p.store.logIn(), 'ok');
});

test('a login that cannot reach the account is undone, so nobody starts over by accident', async () => {
  const s = server(), p = await phone(s);
  s.rows.set('ana', { state: game({ xp: 500 }), revision: 4 });
  s.down = true;
  assert.equal(await p.store.logIn(), 'offline');
  assert.equal(p.store.get().user, null);
  assert.equal(p.session.user, null);
  s.down = false;
  assert.equal(await p.store.logIn(), 'ok');
  assert.equal(p.xp(), 500);
});

test('progress on both sides asks, and either answer works', async () => {
  for (const [keep, want] of [['phone', 50], ['account', 500]] as const) {
    const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
    s.rows.set('ana', { state: game({ xp: 500 }), revision: 4 });
    assert.equal(await p.store.logIn(), 'ok');
    assert.ok(p.store.get().question);
    assert.equal(await p.store.syncNow(), false, 'nothing is saved before the answer');
    assert.equal(s.rows.get('ana')?.state.xp, 500);
    assert.equal(await p.store.choose(keep), true);
    assert.equal(p.store.get().question, null);
    assert.equal(p.xp(), want);
    assert.equal(await p.store.syncNow(), true);
    assert.equal(s.rows.get('ana')?.state.xp, want);
  }
});

test('answering while offline keeps the question', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  s.rows.set('ana', { state: game({ xp: 500 }), revision: 4 });
  await p.store.logIn();
  s.down = true;
  assert.equal(await p.store.choose('phone'), false);
  assert.ok(p.store.get().question);
  assert.equal(p.xp(), 50);
});

test('deciding later leaves both copies alone', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  s.rows.set('ana', { state: game({ xp: 500 }), revision: 4 });
  await p.store.logIn();
  await p.store.decideLater();
  assert.equal(p.store.get().user, null);
  assert.equal(p.xp(), 50);
  assert.equal(s.rows.get('ana')?.state.xp, 500);
});

test('something done while newer progress loads is not silently replaced', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  s.rows.set('ana', { state: game({ xp: 90 }), revision: 2 });
  s.during = () => p.earn(55);
  await p.store.syncNow();
  assert.ok(p.store.get().question);
  assert.equal(p.xp(), 55);
  assert.equal(s.rows.get('ana')?.state.xp, 90);
});

test('something done during an upload is uploaded too', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  p.earn(60);
  s.during = () => p.earn(70);
  assert.equal(await p.store.syncNow(), true);
  assert.equal(s.rows.get('ana')?.state.xp, 70);
});

test('logging out saves first, clears the phone, and logging in brings it back', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50, name: 'Ana' }) });
  await p.store.logIn();
  p.earn(80);
  assert.equal(await p.store.logOut(), true);
  assert.equal(s.rows.get('ana')?.state.xp, 80);
  const after = p.store.get();
  assert.deepEqual([after.user, after.link, after.loggedOut, after.state.name, after.state.phase], [null, null, true, '', 'opening']);
  assert.equal(p.session.user, null);
  await p.store.written();
  assert.ok(![...p.files.values()].join().includes('ana@example.com'), 'no trace of the account stays on the phone');
  assert.equal(await p.store.logIn(), 'ok');
  assert.equal(p.xp(), 80);
  assert.equal(p.store.get().loggedOut, false);
});

test('logging out offline refuses until the player insists', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  p.earn(80);
  s.down = true;
  assert.equal(await p.store.logOut(), false);
  assert.equal(p.xp(), 80);
  assert.deepEqual(p.store.get().user, ANA);
  assert.equal(await p.store.logOut(true), true);
  assert.equal(p.store.get().user, null);
  assert.equal(s.rows.get('ana')?.state.xp, 50);
});

test('the next person to log in does not get the last one\'s progress', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  await p.store.logOut();
  p.session.next = BEN;
  assert.equal(await p.store.logIn(), 'ok');
  assert.equal(p.xp(), 0);
  assert.equal(s.rows.get('ben')?.state.phase, 'opening');
  assert.equal(s.rows.get('ana')?.state.xp, 50);
});

test('days missed while logged out count at the next login', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 200, streak: 4 }) });
  await p.store.logIn();
  await p.store.logOut();
  p.clock.today = '2026-12-30';
  await p.store.logIn();
  const { state } = p.store.get();
  assert.equal(state.today, '2026-12-30');
  assert.equal(state.streak, 0);
  assert.ok(state.xp < 200);
});

test('offline changes survive closing the app and upload later', async () => {
  const s = server(), a = await phone(s, { state: game({ xp: 50 }) });
  await a.store.logIn();
  s.down = true;
  a.earn(65);
  assert.equal(await a.store.syncNow(), false);
  assert.equal(a.store.get().status, 'offline');
  await a.store.written();
  s.down = false;
  const again = await phone(s, { files: a.files });
  assert.deepEqual(again.store.get().user, ANA);
  assert.equal(await again.store.syncNow(), true);
  assert.equal(s.rows.get('ana')?.state.xp, 65);
});

test('two phones on one account: the idle one follows, without a question', async () => {
  const s = server(), a = await phone(s, { state: game({ xp: 50 }) }), b = await phone(s);
  await a.store.logIn();
  await b.store.logIn();
  b.clock.today = '2026-12-28';
  b.store.tick();
  assert.equal(b.store.get().changed, false);
  a.clock.today = '2026-12-28';
  a.store.tick();
  a.earn(999);
  await a.store.syncNow();
  assert.equal(await b.store.syncNow(), true);
  assert.equal(b.xp(), 999);
});

test('a login the server ended keeps the progress, and logging back in carries on', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  p.session.end();
  assert.equal(p.store.get().user, null);
  assert.equal(p.xp(), 50);
  p.earn(70);
  assert.equal(await p.store.logIn(), 'ok');
  assert.equal(p.store.get().question, null);
  assert.equal(s.rows.get('ana')?.state.xp, 70);
});

test('erasing while logged in reaches the account', async () => {
  const s = server(), p = await phone(s, { state: game({ xp: 50 }) });
  await p.store.logIn();
  p.store.reset();
  assert.equal(await p.store.syncNow(), true);
  assert.equal(s.rows.get('ana')?.state.phase, 'opening');
});

test('damaged files start fresh instead of crashing', async () => {
  const p = await phone(server(), { files: new Map([[GAME_KEY, '{oops'], [META_KEY, 'nope']]) });
  assert.equal(p.store.get().state.phase, 'opening');
});
