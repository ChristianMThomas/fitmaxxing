import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exercisesOf } from '../src/data/physiques/index.ts';
import { type Auth, type Disk, GAME_KEY, GameStore, type Steps } from '../src/game/account.ts';
import * as g from '../src/game/engine.ts';
import type { Cloud } from '../src/game/sync.ts';

// 2026-12-28 is a Monday. Every day is a workout day here, so a missed mission always opens a penalty.
const MON = '2026-12-28', TUE = '2026-12-29', WED = '2026-12-30';
const gymDay = (day: Partial<g.Day> = {}): g.Day => ({ ...g.emptyDay(), stretch: true, ...day });
const game = (p: Partial<g.State> = {}): g.State => ({ ...g.newGame(MON), phase: 'app', cycle: 1, day: gymDay(), ...p });
/** A Monday where only the steps are missing. */
function onlyStepsLeft(p: Partial<g.State> = {}): g.State {
  let s = game({ physique: 'lightning-striker', ...p });
  const plan = g.missions(s).find((m) => m.id === 'workout');
  assert.ok(plan);
  s = { ...s, day: { ...s.day, sets: Object.fromEntries(allSets(s)) } };
  assert.deepEqual(g.missions(s).filter((m) => !m.done).map((m) => m.id), ['steps']);
  return s;
}
const allSets = (s: g.State) => exercisesOf(s.physique, s.split).map((e) => [g.setKey(s.physique, s.split, e.id), e.sets] as const);

async function phone(state: g.State, o: { status?: 'none' | 'ask' | 'on'; walked?: Record<string, number>; today?: string; auth?: Auth } = {}) {
  const files = new Map([[GAME_KEY, JSON.stringify(state)]]);
  const h = { today: o.today ?? MON, status: o.status ?? 'on', walked: o.walked ?? {}, locked: false, from: '' };
  const disk: Disk = {
    getItem: async (k) => files.get(k) ?? null,
    multiSet: async (pairs) => { for (const [k, v] of pairs) files.set(k, v); },
  };
  const steps: Steps = {
    status: async () => h.status,
    connect: async () => { h.status = 'on'; },
    read: async (from) => { h.from = from; if (h.locked) throw new Error('locked'); return h.walked; },
  };
  const store = await GameStore.open(disk, o.auth ?? null, (n = 0) => g.addDays(h.today, n), steps);
  return { store, h, files, day: () => store.get().state.day };
}

test('10,000 steps tick the mission once, and it counts as progress to save', async () => {
  const p = await phone(game(), { walked: { [MON]: 9999 } });
  assert.equal(p.day().steps, false);
  assert.equal(p.store.get().stepsToday, 9999);
  const before = g.totalXp(p.store.get().state);
  p.h.walked = { [MON]: 10000 };
  await p.store.tick();
  assert.equal(p.day().steps, true);
  assert.equal(p.store.get().changed, true);
  await p.store.tick();
  assert.equal(g.totalXp(p.store.get().state), before + g.XP.steps);
});

test('steps from last night are counted before a penalty is given', async () => {
  const s = onlyStepsLeft({ streak: 4 });
  const walked = await phone(s, { today: TUE, walked: { [MON]: 10400 } });
  assert.equal(walked.store.get().state.penaltyDue, false);
  assert.equal(walked.store.get().state.streak, 5);
  assert.equal(walked.h.from, MON);
  const lazy = await phone(s, { today: TUE, walked: { [MON]: 4000 } });
  assert.equal(lazy.store.get().state.penaltyDue, true);
});

test('each missed day is judged by its own steps', async () => {
  const p = await phone(onlyStepsLeft(), { today: WED, walked: { [MON]: 12000, [TUE]: 0, [WED]: 11000 } });
  assert.equal(p.store.get().state.today, WED);
  assert.equal(p.day().steps, true);
  assert.equal(p.store.get().state.counters.stamina, 1);
});

test('a rank earned overnight is shown', async () => {
  const p = await phone(onlyStepsLeft({ clears: g.CLEARS_PER_RANK_UP - 1 }), { today: TUE, walked: { [MON]: 10000 } });
  assert.equal(p.store.get().state.rank, 1);
  assert.equal(p.store.get().rankedOvernight, true);
  p.store.seenRankUp();
  assert.equal(p.store.get().rankedOvernight, false);
});

test('without access the hand tick works, and nothing is ticked or unticked by itself', async () => {
  const p = await phone(game(), { status: 'ask', walked: { [MON]: 20000 } });
  assert.equal(p.store.get().health, 'ask');
  assert.equal(p.store.get().stepsToday, null);
  assert.equal(p.day().steps, false);
  p.store.update((s) => g.toggleHabit(s, 'steps'));
  p.h.status = 'on'; p.h.walked = {};
  await p.store.tick();
  assert.equal(p.day().steps, true);
  assert.equal(p.store.get().stepsToday, 0);
});

test('connecting reads the steps right away', async () => {
  const p = await phone(game(), { status: 'ask', walked: { [MON]: 15000 } });
  assert.equal(await p.store.connectHealth(), true);
  assert.equal(p.store.get().health, 'on');
  assert.equal(p.day().steps, true);
});

test('a paused game ignores steps', async () => {
  const p = await phone(g.pause(game()), { walked: { [MON]: 15000 } });
  assert.equal(p.day().steps, false);
});

test('a locked phone delays the new day, but never for good', async () => {
  const p = await phone(onlyStepsLeft(), { walked: {} });
  p.h.today = TUE; p.h.locked = true;
  await p.store.tick();
  assert.equal(p.store.get().state.today, MON);
  p.h.locked = false; p.h.walked = { [MON]: 10000 };
  await p.store.tick();
  assert.equal(p.store.get().state.today, TUE);
  assert.equal(p.store.get().state.penaltyDue, false);
  p.h.today = WED; p.h.locked = true;
  for (let i = 0; i < 4; i++) await p.store.tick();
  assert.equal(p.store.get().state.today, WED);
});

test('an unreadable phone still opens', async () => {
  const p = await phone(game());
  p.h.locked = true;
  const again = await GameStore.open({ getItem: async (k) => p.files.get(k) ?? null, multiSet: async () => {} }, null, () => TUE,
    { status: async () => 'on', connect: async () => {}, read: async () => { throw new Error('locked'); } });
  assert.equal(again.get().state.today, TUE);
});

test('the step count is never written to the disk or the account', async () => {
  let row: Cloud | null = null;
  const auth: Auth = {
    logIn: async () => ({ id: 'ana', email: null }), logOut: async () => {}, onEnded: () => () => {},
    saves: () => ({
      read: async () => row, create: async (state) => (row = { state, revision: 1 }),
      write: async (state, revision) => (row = { state, revision: revision + 1 }),
    }),
  };
  const p = await phone(game(), { walked: { [MON]: 13579 }, auth });
  assert.equal(await p.store.logIn(), 'ok');
  await p.store.written();
  assert.equal(p.store.get().stepsToday, 13579);
  assert.equal((row as Cloud | null)?.state.day.steps, true);
  assert.ok(!JSON.stringify([row, ...p.files.values()]).includes('13579'));
});
