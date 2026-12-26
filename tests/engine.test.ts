import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exercisesOf, setsOf, SPLITS } from '../src/data/plan.ts';
import * as g from '../src/game/engine.ts';

const start = (): g.State => ({ ...g.newGame('2026-12-26'), phase: 'app' });
const clear = (s: g.State): g.State => {
  let n = s;
  if (g.isGymDay(s)) {
    for (const e of exercisesOf(s.split)) n = g.setSets(n, s.split, e.id, e.sets);
    n = g.toggleHabit(n, 'steps');
  } else n = g.toggleHabit(n, 'walk');
  return g.toggleHabit(n, 'stretch');
};
const clearDays = (s: g.State, k: number) => { for (let i = 0; i < k; i++) s = g.nextDay(clear(s)); return s; };

test('the split matches Christian’s list', () => {
  assert.deepEqual(SPLITS.map((s) => s.sections.map((x) => x.exercises.length)), [[7, 1, 3], [8, 1, 3], [4, 1, 3], [4, 1]]);
  assert.deepEqual(SPLITS.map((_, i) => setsOf(i)), [39, 36, 24, 15]);
  const ids = SPLITS.flatMap((_, i) => exercisesOf(i).map((e) => `${i}:${e.id}`));
  assert.equal(new Set(ids).size, ids.length);
});

test('a cleared gym day gives 100 XP, a streak day and level 2', () => {
  const s = clear(start());
  assert.equal(g.dayXp(s), 100);
  assert.equal(g.liveStreak(s), 1);
  assert.equal(g.level(g.totalXp(s)).level, 2);
  const n = g.nextDay(s);
  assert.equal(n.split, 1);
  assert.equal(n.streak, 1);
  assert.equal(n.penaltyDue, false);
});

test('unticking takes the XP back', () => {
  const s = g.toggleHabit(g.toggleHabit(start(), 'steps'), 'steps');
  assert.equal(g.dayXp(s), 0);
});

test('four gym days and three rest days in the first week', () => {
  let s = start();
  const gym: boolean[] = [];
  for (let i = 0; i < 7; i++) { gym.push(g.isGymDay(s)); s = g.nextDay(s); }
  assert.deepEqual(gym, [true, true, false, true, true, false, false]);
});

test('missing the first day is free, a later miss opens a penalty', () => {
  const one = g.nextDay(start());
  assert.equal(one.penaltyDue, false);
  assert.equal(g.nextDay(one).penaltyDue, true);
});

test('finishing the penalty keeps the streak', () => {
  let s = g.nextDay(clearDays(start(), 2)); // miss day 3
  assert.equal(s.penaltyDue, true);
  assert.equal(s.streak, 2);
  s = g.nextDay(clear(g.finishPenalty(s)));
  assert.equal(s.streak, 3);
  assert.equal(s.notice, null);
});

test('skipping a penalty costs the streak and 30 XP', () => {
  const s = g.nextDay(clearDays(start(), 2));
  const xp = s.xp;
  const n = g.nextDay(s);
  assert.equal(n.streak, 0);
  assert.equal(n.xp, xp - 30);
  assert.equal(n.skips, 1);
  assert.equal(n.notice?.streakLost, 2);
});

test('skipping three in a row drops one rank, never below E', () => {
  let s: g.State = { ...g.nextDay(clearDays(start(), 2)), rank: 2 };
  for (let i = 0; i < 3; i++) s = g.nextDay(s);
  assert.equal(s.rank, 1);
  assert.equal(s.skips, 0);
  assert.equal(s.notice?.rankAfter, 1);
  for (let i = 0; i < 12; i++) s = g.nextDay(s);
  assert.equal(s.rank, 0);
  assert.ok(s.xp >= 0);
});

test('seven cleared days in a row raise the rank once', () => {
  let s = clear(clearDays(start(), 6));
  assert.equal(s.rank, 1);
  s = g.nextDay(s);
  assert.equal(s.clears, 0);
  assert.equal(clear(s).rank, 1);
});

test('pausing stops penalties, and today is not judged after coming back', () => {
  let s = g.pause(g.nextDay(clearDays(start(), 2)));
  for (let i = 0; i < 5; i++) s = g.nextDay(s);
  assert.equal(s.streak, 2);
  assert.equal(s.penaltyDue, false);
  s = g.nextDay(g.resume(s));
  assert.equal(s.penaltyDue, false);
  assert.equal(s.streak, 2);
});

test('catchUp walks every missed day, across a month end and clock changes', () => {
  assert.equal(g.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(g.addDays('2027-03-13', 2), '2027-03-15');
  const s = g.catchUp(clear(start()), '2026-12-30');
  assert.equal(s.today, '2026-12-30');
  assert.equal(s.cycle, 4);
  assert.equal(g.catchUp(s, '2026-12-01').today, '2026-12-30');
});

test('a bonus workout on a rest day still counts', () => {
  let s = clearDays(start(), 2);
  assert.equal(g.isGymDay(s), false);
  for (const e of exercisesOf(2)) s = g.setSets(s, 2, e.id, e.sets);
  assert.equal(g.dayXp(s), 60);
  assert.equal(g.nextDay(s).split, 3);
});
