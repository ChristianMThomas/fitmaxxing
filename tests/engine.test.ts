import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exercisesOf, goalAt, PHYSIQUES, physiqueOf, recommend, setsOf } from '../src/data/physiques/index.ts';
import type { PhysiqueId } from '../src/data/types.ts';
import * as g from '../src/game/engine.ts';

const SW = 'scholar-warrior', LS = 'lightning-striker';
const start = (physique: PhysiqueId = SW): g.State => g.beginGame(g.newGame('2026-12-28'), physique) // a Monday;
const train = (s: g.State, split = s.split): g.State =>
  exercisesOf(s.physique, split).reduce((n, e) => g.setSets(n, split, e.id, e.sets), s);
const clear = (s: g.State): g.State => {
  let n = s.day.kind === 'gym' ? train(s) : s;
  for (const m of g.missions(n)) if (m.id !== 'workout' && !m.done) n = g.toggleHabit(n, m.id);
  return n;
};
const clearDays = (s: g.State, k: number) => { for (let i = 0; i < k; i++) s = g.nextDay(clear(s)); return s; };

test('the split matches Christian’s list', () => {
  assert.deepEqual(physiqueOf(SW).splits.map((s) => s.sections.map((x) => x.exercises.length)), [[7, 1, 3], [8, 1, 3], [4, 1, 3], [4, 1]]);
  assert.deepEqual(physiqueOf(SW).splits.map((_, i) => setsOf(SW, i)), [39, 36, 24, 15]);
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
  for (let i = 0; i < 7; i++) { gym.push(s.day.kind === 'gym'); s = g.nextDay(s); }
  assert.deepEqual(gym, [true, true, false, true, true, false, false]);
});

test('missing the first day is free, a later miss opens a penalty', () => {
  const one = g.nextDay(start());
  assert.equal(one.penaltyDue, false);
  assert.equal(g.nextDay(one).penaltyDue, true);
});

test('leaving a rest day costs nothing, and clearing it still counts', () => {
  const rest = clearDays(start(), 2);
  assert.equal(rest.day.kind, 'rest');
  const left = g.nextDay(rest);
  assert.deepEqual([left.penaltyDue, left.streak, left.clears], [false, 2, 2]);
  assert.equal(g.nextDay(clear(rest)).streak, 3);
});

test('finishing the penalty keeps the streak', () => {
  let s = g.nextDay(clearDays(start(), 3)); // miss day 4, a gym day
  assert.equal(s.penaltyDue, true);
  assert.equal(s.streak, 3);
  s = g.nextDay(clear(g.finishPenalty(s)));
  assert.equal(s.streak, 4);
  assert.equal(s.notice, null);
});

test('skipping a penalty costs the streak and 30 XP', () => {
  const s = g.nextDay(clearDays(start(), 3));
  const xp = s.xp;
  const n = g.nextDay(s);
  assert.equal(n.streak, 0);
  assert.equal(n.xp, xp - 30);
  assert.equal(n.skips, 1);
  assert.equal(n.notice?.streakLost, 3);
});

test('skipping three in a row drops one rank, never below E', () => {
  let s: g.State = { ...g.nextDay(clearDays(start(), 3)), rank: 2 };
  for (let i = 0; i < 5; i++) s = g.nextDay(s); // Friday to Wednesday, with a free weekend
  assert.equal(s.rank, 1);
  assert.equal(s.skips, 0);
  assert.equal(s.notice?.rankAfter, 1);
  for (let i = 0; i < 21; i++) s = g.nextDay(s);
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
  let s = g.pause(g.nextDay(clearDays(start(), 3)));
  for (let i = 0; i < 5; i++) s = g.nextDay(s);
  assert.equal(s.streak, 3);
  assert.equal(s.penaltyDue, false);
  s = g.nextDay(g.resume(s));
  assert.equal(s.penaltyDue, false);
  assert.equal(s.streak, 3);
});

test('catchUp walks every missed day, across a month end and clock changes', () => {
  assert.equal(g.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(g.addDays('2027-03-13', 2), '2027-03-15');
  const s = g.catchUp(clear(start()), '2027-01-01');
  assert.equal(s.today, '2027-01-01');
  assert.equal(s.cycle, 4);
  assert.equal(g.catchUp(s, '2026-12-01').today, '2027-01-01');
});

test('a bonus workout on a rest day still counts', () => {
  let s = clearDays(start(), 2);
  assert.equal(s.day.kind, 'rest');
  s = train(s, 2);
  assert.equal(g.dayXp(s), 60);
  assert.equal(g.nextDay(s).split, 3);
});

test('every plan is well formed', () => {
  for (const p of PHYSIQUES) {
    assert.equal(p.week.length, 7);
    assert.equal(p.week.filter((k) => k === 'gym').length, p.splits.length);
    p.splits.forEach((split, i) => {
      const all = exercisesOf(p.id, i);
      assert.equal(new Set(all.map((e) => e.id)).size, all.length);
      for (const e of all) {
        if (e.perSet) assert.equal(e.perSet.length, e.sets);
        if (e.grips) assert.equal(e.sets % e.grips.length, 0);
      }
      for (const s of split.sections) if (s.circuit) assert.equal(new Set(s.exercises.map((e) => e.sets)).size, 1);
    });
  }
});

test('Lightning Hunter matches the approved plan', () => {
  const p = physiqueOf(LS);
  assert.equal(p.calories, 2200);
  assert.deepEqual(p.splits.map((_, i) => exercisesOf(LS, i).map((e) => `${e.id} ${e.label}`)), [
    ['three-way-raise 10, failure, 10, failure', 'pike-push-ups 10, failure, 10, failure', 'pull-ups 3 x failure',
      'inverted-rows 3 x failure', 'bicep-curls 3 x failure', 'diamond-push-ups 1 x 10', 'close-grip-push-ups 1 x 10',
      'pseudo-planche-push-ups 1 x 10', 'reverse-hand-push-ups 1 x 10',
      'leg-raise 3 x 10', 'dragon-flags 3 x 10', 'weighted-plank 3 x 1 minute'],
    ['box-jumps 3 x 10', 'squat 3 x 10', 'split-squats 3 x 10 / leg', 'leg-raise 3 x 10', 'dragon-flags 3 x 10', 'weighted-plank 3 x 1 minute'],
    ['pike-push-ups 3 x 10', 'push-ups 3 x 10', 'pull-ups 3 x 10', 'dips 3 x 10', 'archer-push-ups 3 x 10', 'v-sits 3 x 10',
      'dead-hangs 3 x 30 seconds', 'l-sits 3 x 30 seconds', 'leg-raise 3 x 10', 'dragon-flags 3 x 10', 'weighted-plank 3 x 1 minute'],
  ]);
  assert.deepEqual(p.splits.map((_, i) => setsOf(LS, i)), [30, 18, 33]);
});

test('Lightning Hunter week: three gym days, one jog, steps every day, 100 XP at most', () => {
  let s = start(LS);
  const kinds: string[] = [], splits: number[] = [];
  for (let i = 0; i < 7; i++) {
    kinds.push(s.day.kind);
    if (s.day.kind === 'gym') splits.push(s.split);
    assert.ok(g.missions(s).some((m) => m.id === 'steps'));
    s = clear(s);
    assert.ok(g.dayCleared(s) && g.dayXp(s) <= 100);
    s = g.nextDay(s);
  }
  assert.deepEqual(kinds, ['gym', 'rest', 'gym', 'rest', 'gym', 'jog', 'rest']);
  assert.deepEqual(splits, [0, 1, 2]);
  assert.equal(s.split, 0);
  assert.equal(s.rank, 1);
});

test('a circuit moves to the next exercise and rests after each round', () => {
  let s = start(LS);
  const order: string[] = [], rests: number[] = [];
  let at = 'pike-push-ups';
  for (let i = 1; i <= 12; i++) {
    order.push(at);
    s = g.setSets(s, 2, at, g.setsDone(s.day, LS, 2, at) + 1);
    const next = g.afterSet(s, 2, at);
    if (next.rest) rests.push(i);
    at = next.exercise;
  }
  const round = ['pike-push-ups', 'push-ups', 'pull-ups', 'dips'];
  assert.deepEqual(order, [...round, ...round, ...round]);
  assert.deepEqual(rests, [4, 8]);
});

test('switching keeps XP, rank and streak, and a finished day stays finished', () => {
  const before = clear(clearDays(start(), 3));
  const s = g.switchPhysique(before, LS);
  assert.deepEqual([g.totalXp(s), s.rank, g.liveStreak(s)], [g.totalXp(before), before.rank, g.liveStreak(before)]);
  const n = g.nextDay(s);
  assert.deepEqual([n.day.kind, n.split, n.planDay], ['gym', 0, 0]);
  const fresh = g.switchPhysique(g.nextDay(clearDays(start(), 1)), LS);
  assert.deepEqual([fresh.day.kind, fresh.split], ['gym', 0]);
});

test('progress saved by the first version still loads', () => {
  const { physique, planDay, ...rest } = clearDays(start(), 3);
  const { kind, jog, ...day } = rest.day;
  const s = g.migrate(JSON.parse(JSON.stringify({ ...rest, version: 1, day: { ...day, sets: { '2:squat': 2 } } })));
  assert.ok(s);
  assert.deepEqual([s.version, s.physique, s.day.kind, s.split, s.xp], [3, SW, 'gym', 2, rest.xp]);
  assert.equal(g.setsDone(s.day, SW, 2, 'squat'), 2);
  assert.equal(g.migrate({ version: 9 }), null);
});

test('Precision Soldier matches the approved plan', () => {
  const p = physiqueOf('precision-soldier');
  const abs = ['leg-raise 3 x 10', 'dragon-flags 3 x 10', 'weighted-plank 3 x 1 minute'];
  assert.equal(p.calories, 2400);
  assert.deepEqual(p.splits.map((_, i) => exercisesOf(p.id, i).map((e) => `${e.id} ${e.label}`)), [
    ['shoulder-press 3 x 10', 'lateral-raise 3 x 10', 'ez-curl 3 x 10', 'dips 3 x 10', ...abs],
    ['weighted-pull-ups 3 x 10', 'dumbbell-row 3 x 10 / arm', 'tuck-front-lever 3 x 15 seconds', 'woodchopper 3 x 10 / side',
      'ab-wheel 3 x 10', 'hollow-hold 3 x 30 seconds', ...abs],
    ['box-jumps 3 x 10', 'squat 3 x 10', 'romanian-deadlift 3 x 10', 'farmers-carry 3 x 40 seconds', ...abs],
    ['chin-ups 3 x 10', 'archer-push-ups 3 x 10', 'diamond-push-ups 3 x 10', 'pike-push-ups 3 x 10', 'hammer-curls 3 x 10', ...abs],
  ]);
  assert.deepEqual(p.splits.map((_, i) => setsOf(p.id, i)), [21, 27, 21, 24]);
  assert.deepEqual(p.week, ['gym', 'gym', 'rest', 'gym', 'gym', 'jog', 'rest']);
});

test('picked days decide which weekdays have missions, and each workout comes up in order', () => {
  let s = g.setWorkoutDays(start(LS), [6, 2, 4]); // Tuesday, Thursday, Saturday
  assert.deepEqual(s.workoutDays, [2, 4, 6]);
  const kinds: string[] = [], splits: number[] = [];
  for (let i = 0; i < 7; i++) {
    kinds.push(s.day.kind);
    if (s.day.kind === 'gym') splits.push(s.split);
    s = g.nextDay(clear(s));
  }
  assert.deepEqual(kinds, ['rest', 'gym', 'rest', 'gym', 'rest', 'gym', 'jog']);
  assert.deepEqual(splits, [0, 1, 2]);
});

test('picking days needs one for each workout, and a started day stays as it is', () => {
  const s = start(LS);
  assert.equal(g.setWorkoutDays(s, [1, 3]), s);
  assert.equal(g.setWorkoutDays(s, [1, 1, 3]), s);
  assert.equal(g.setWorkoutDays(s, [2, 4, 6]).day.kind, 'rest');
  const n = g.setWorkoutDays(g.toggleHabit(s, 'steps'), [2, 4, 6]);
  assert.equal(n.day.kind, 'gym');
  assert.equal(g.nextDay(n).day.kind, 'gym');
});

test('setup starts on the plan for that weekday', () => {
  assert.equal(g.beginGame(g.newGame('2026-12-27'), SW).day.kind, 'rest');
  assert.equal(g.beginGame(g.newGame('2026-12-26'), LS).day.kind, 'jog');
});

test('every choice of days gives each plan its jog', () => {
  for (const p of PHYSIQUES) for (let mask = 0; mask < 128; mask++) {
    const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => mask & (1 << d));
    if (days.length !== p.splits.length) continue;
    const week = g.weekOf(g.setWorkoutDays(start(p.id), days));
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter((d) => week[d] === 'gym'), days);
    assert.equal(week.filter((k) => k === 'jog').length, p.week.includes('jog') ? 1 : 0);
  }
});

test('the next goal skips rest days and names the workout that is due', () => {
  const s = start(LS);
  assert.deepEqual(g.nextGoal(s), { date: '2026-12-30', title: `${physiqueOf(LS).splits[0].name} workout` });
  assert.deepEqual(g.nextGoal(clear(s)), { date: '2026-12-30', title: `${physiqueOf(LS).splits[1].name} workout` });
  assert.deepEqual(g.nextGoal(clearDays(s, 4)), { date: '2027-01-02', title: 'Easy jog' });
});

test('switching keeps picked days only when the number of workouts matches', () => {
  const s = g.setWorkoutDays(start(), [0, 2, 3, 5]);
  assert.deepEqual(g.switchPhysique(s, 'precision-soldier').workoutDays, [0, 2, 3, 5]);
  assert.equal(g.switchPhysique(s, LS).workoutDays, null);
});

test('progress from version 2 keeps everything and gets the suggested days', () => {
  const { workoutDays, ...old } = clearDays(start(), 2);
  const s = g.migrate({ ...old, version: 2, day: { ...old.day, kind: 'gym' } });
  assert.ok(s);
  assert.deepEqual([s.version, s.workoutDays, s.day.kind, s.xp, s.streak, s.split], [3, null, 'rest', old.xp, 2, 2]);
  const started = g.migrate({ ...old, version: 2, day: { ...old.day, kind: 'gym', steps: true } });
  assert.equal(started?.day.kind, 'gym');
});

test('height and weight pick the recommended physique', () => {
  assert.equal(recommend(65, 120), LS);
  assert.equal(recommend(65, 160), 'precision-soldier');
  assert.equal(recommend(67, 135), LS);
  assert.equal(recommend(67, 190), SW);
  for (const height of [68, 69, 70, 72, 76]) assert.equal(recommend(height, 150), SW);
});

test('Scholar Warrior aims for 185 to 200 lb from 5\'9" to 6\'0", and scales outside that', () => {
  const goal = (height: number) => goalAt(physiqueOf(SW), height).map(Math.round);
  for (const height of [69, 70, 72]) assert.deepEqual(goal(height), [185, 200]);
  assert.deepEqual(goal(68), [180, 194]);
  assert.deepEqual(goal(74), [195, 211]);
  assert.deepEqual(goalAt(physiqueOf(LS), 65).map(Math.round), [125, 135]);
  assert.equal(physiqueOf(SW).calories, 2600);
});
