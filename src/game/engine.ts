import { exercisesOf, PHYSIQUES, physiqueOf, sectionOf, setsOf } from '../data/physiques/index.ts';
import type { DayKind, PhysiqueId } from '../data/types.ts';

// All the game rules live here as plain functions, so they can be tested without a phone.

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'] as const;
export const XP = { workout: 60, steps: 25, stretch: 15, walk: 25, jog: 60 };
/** Extra missions can't push a day past this. */
export const DAILY_XP_CAP = 100;
export const SKIP_XP_LOSS = 30;
export const SKIPS_PER_RANK_DROP = 3;
export const CLEARS_PER_RANK_UP = 7;
export const STEP_GOAL = 10000;

export type Stats = { height: number; weight: number; age: number; lifting: 0 | 1 | 2; metric: boolean };
export type Counters = { strength: number; stamina: number; agility: number };
export type Habit = 'steps' | 'stretch' | 'walk' | 'jog';
export type Day = {
  /** Fixed when the day opens, so switching physiques can't rewrite a day already in progress. */
  kind: DayKind;
  /** Sets done, keyed by "physique:split:exercise". */
  sets: Record<string, number>;
  steps: boolean;
  stretch: boolean;
  walk: boolean;
  jog: boolean;
  penaltyDone: boolean;
  /** True if training was paused at any point today, so today is never judged. */
  off: boolean;
  rankedUp: boolean;
};
export type Notice = {
  skipped: number;
  xpLost: number;
  streakLost: number;
  rankBefore: number;
  rankAfter: number;
};
export type State = {
  version: 3;
  phase: 'opening' | 'stats' | 'physique' | 'app';
  name: string;
  stats: Stats;
  /** Local date, YYYY-MM-DD. */
  today: string;
  /** Days added by the "Skip to tomorrow" test tool. */
  dayOffset: number;
  /** Days played in total. */
  cycle: number;
  physique: PhysiqueId;
  /** Days since this physique was started. -1 means it starts tomorrow. */
  planDay: number;
  /** Weekdays to train on, 0 is Sunday. Null until the player picks, and the suggested days are used. */
  workoutDays: number[] | null;
  /** The next workout in the split, from 0. */
  split: number;
  day: Day;
  xp: number;
  rank: number;
  streak: number;
  /** Days cleared in a row toward the next rank. */
  clears: number;
  skips: number;
  penaltyDue: boolean;
  paused: boolean;
  counters: Counters;
  notice: Notice | null;
};
export type Mission = { id: 'workout' | Habit; title: string; sub: string; xp: number; done: boolean };

export const emptyDay = (off = false, kind: DayKind = 'gym'): Day => ({
  kind, sets: {}, steps: false, stretch: false, walk: false, jog: false, penaltyDone: false, off, rankedUp: false,
});

export const newGame = (today: string): State => ({
  version: 3, phase: 'opening', name: '',
  stats: { height: 70, weight: 165, age: 24, lifting: 1, metric: false },
  today, dayOffset: 0, cycle: 0, physique: 'scholar-warrior', planDay: 0, workoutDays: null, split: 0, day: emptyDay(),
  xp: 0, rank: 0, streak: 0, clears: 0, skips: 0,
  penaltyDue: false, paused: false,
  counters: { strength: 0, stamina: 0, agility: 0 }, notice: null,
});

export const dateKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (key: string, n: number): string => {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
};

export const setKey = (id: PhysiqueId, split: number, exercise: string) => `${id}:${split}:${exercise}`;
export const setsDone = (day: Day, id: PhysiqueId, split: number, exercise: string) =>
  day.sets[setKey(id, split, exercise)] ?? 0;
export const splitSetsDone = (day: Day, id: PhysiqueId, split: number) =>
  exercisesOf(id, split).reduce((n, e) => n + setsDone(day, id, split, e.id), 0);
/** The workout finished today, from any physique, so switching never takes a finished workout away. */
export function finishedWorkout(day: Day): { physique: PhysiqueId; split: number } | null {
  for (const p of PHYSIQUES) {
    const split = p.splits.findIndex((_, i) => splitSetsDone(day, p.id, i) >= setsOf(p.id, i));
    if (split >= 0) return { physique: p.id, split };
  }
  return null;
}

export const weekday = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
/** The days the player picked, or the suggested ones. */
export const workoutDaysOf = (s: State): number[] =>
  s.workoutDays ?? physiqueOf(s.physique).week.flatMap((k, i) => (k === 'gym' ? [(i + 1) % 7] : []));
/** What each weekday holds, from Sunday. A weekly jog goes on the first day of the longest break. */
export function weekOf(s: State): DayKind[] {
  const days = workoutDaysOf(s);
  const week = Array.from({ length: 7 }, (_, i): DayKind => (days.includes(i) ? 'gym' : 'rest'));
  if (physiqueOf(s.physique).week.includes('jog')) {
    let longest = 0, jog = -1;
    for (const d of days) {
      let n = 0;
      while (week[(d + n + 1) % 7] === 'rest') n += 1;
      if (n > longest) { longest = n; jog = (d + 1) % 7; }
    }
    if (jog >= 0) week[jog] = 'jog';
  }
  return week;
}
const kindOn = (s: State, date: string): DayKind => weekOf(s)[weekday(date)];
export const dayStarted = (d: Day) => d.steps || d.stretch || d.walk || d.jog || Object.values(d.sets).some((n) => n > 0);
/** Fits today to the plan, unless the player already did something today. */
const refitToday = (s: State): State =>
  (dayStarted(s.day) ? s : { ...s, day: { ...s.day, kind: kindOn(s, s.today) } });

/** Needs exactly one day for each workout in the split. */
export function setWorkoutDays(s: State, days: number[]): State {
  const picked = [...new Set(days)].filter((d) => d >= 0 && d < 7).sort((a, b) => a - b);
  if (picked.length !== physiqueOf(s.physique).splits.length) return s;
  return refitToday({ ...s, workoutDays: picked });
}

/** The split moves on only when its workout is finished, so a missed workout comes back on the next workout day. */
function splitAfterToday(s: State): number {
  const finished = finishedWorkout(s.day);
  return finished?.physique === s.physique && s.planDay >= 0 ? (finished.split + 1) % physiqueOf(s.physique).splits.length : s.split;
}
/** The next workout or jog after today. */
export function nextGoal(s: State): { title: string; date: string } {
  let date = addDays(s.today, 1);
  while (kindOn(s, date) === 'rest') date = addDays(date, 1);
  return { date, title: kindOn(s, date) === 'jog' ? 'Easy jog' : `${physiqueOf(s.physique).splits[splitAfterToday(s)].name} workout` };
}

export function missions(s: State): Mission[] {
  const d = s.day, plan = physiqueOf(s.physique), finished = finishedWorkout(d);
  const steps: Mission = {
    id: 'steps', title: 'Walk 10,000 steps',
    sub: plan.dailySteps ? 'Every day, ticked by hand for now' : 'In the morning, ticked by hand for now', xp: XP.steps, done: d.steps,
  };
  const stretch: Mission = {
    id: 'stretch', title: 'Stretch for 5 minutes', sub: 'Tick it when you are done', xp: XP.stretch, done: d.stretch,
  };
  if (d.kind === 'gym') {
    const id = finished?.physique ?? s.physique, split = finished?.split ?? s.split;
    return [
      {
        id: 'workout', title: `${physiqueOf(id).splits[split].name} workout`,
        sub: `Day ${split + 1}, ${splitSetsDone(d, id, split)} of ${setsOf(id, split)} sets`, xp: XP.workout, done: !!finished,
      },
      steps, stretch,
    ];
  }
  const rest: Mission[] = [
    // Whichever was already done today stays, even after switching physiques.
    !d.walk && (plan.dailySteps || d.steps) ? steps
      : { id: 'walk', title: 'Easy 10 minute walk', sub: 'Rest day, keep it light', xp: XP.walk, done: d.walk },
    stretch,
  ];
  if (d.kind === 'jog') {
    rest.unshift({ id: 'jog', title: 'Easy 20 to 30 minute jog', sub: 'Once a week, at a pace you can talk at', xp: XP.jog, done: d.jog });
  }
  // Training on a rest day is optional, and still counts when it happens.
  if (finished) {
    rest.unshift({ id: 'workout', title: `${physiqueOf(finished.physique).splits[finished.split].name} workout`, sub: 'Bonus workout', xp: XP.workout, done: true });
  }
  return rest;
}

export const dayXp = (s: State) => Math.min(DAILY_XP_CAP, missions(s).reduce((n, m) => n + (m.done ? m.xp : 0), 0));
export const dayCleared = (s: State) => missions(s).every((m) => m.done);
export const penaltyOpen = (s: State) => s.penaltyDue && !s.day.penaltyDone && !s.paused;
export const totalXp = (s: State) => s.xp + dayXp(s);
export const liveStreak = (s: State) => s.streak + (dayCleared(s) && !s.day.off ? 1 : 0);

const done = (s: State, id: Mission['id']) => (missions(s).some((m) => m.id === id && m.done) ? 1 : 0);
export const liveCounters = (s: State): Counters => ({
  strength: s.counters.strength + done(s, 'workout'),
  stamina: s.counters.stamina + done(s, 'steps') + done(s, 'walk') + done(s, 'jog'),
  agility: s.counters.agility + done(s, 'stretch'),
});

/** Level 1 needs 100 XP, and each level after that needs 25 more than the last. */
export function level(xp: number) {
  let n = 1, need = 100, left = xp;
  while (left >= need) { left -= need; n += 1; need += 25; }
  return { level: n, into: left, need };
}

/** Rank goes up as soon as the seventh day in a row is cleared. */
export function checkRankUp(s: State): State {
  if (s.day.rankedUp || s.day.off || s.rank >= RANKS.length - 1) return s;
  if (!dayCleared(s) || penaltyOpen(s) || s.clears + 1 < CLEARS_PER_RANK_UP) return s;
  return { ...s, rank: s.rank + 1, day: { ...s.day, rankedUp: true } };
}

export function setSets(s: State, split: number, exercise: string, n: number): State {
  const e = exercisesOf(s.physique, split).find((x) => x.id === exercise);
  if (!e) return s;
  const count = Math.max(0, Math.min(e.sets, n));
  return checkRankUp({ ...s, day: { ...s.day, sets: { ...s.day.sets, [setKey(s.physique, split, exercise)]: count } } });
}

/**
 * Where to go once a set is done. In a circuit that is the next exercise, with a rest only after a full round.
 * Otherwise it is the same exercise, with a rest between sets.
 */
export function afterSet(s: State, split: number, exercise: string): { exercise: string; rest: boolean } {
  const count = (id: string) => setsDone(s.day, s.physique, split, id);
  const section = sectionOf(s.physique, split, exercise);
  if (!section?.circuit) {
    const e = section?.exercises.find((x) => x.id === exercise);
    return { exercise, rest: !!e && count(exercise) < e.sets };
  }
  const open = section.exercises.filter((e) => count(e.id) < e.sets);
  if (!open.length) return { exercise, rest: false };
  const round = Math.min(...open.map((e) => count(e.id)));
  const at = section.exercises.findIndex((e) => e.id === exercise);
  const waiting = open.filter((e) => count(e.id) === round);
  const next = waiting.find((e) => section.exercises.indexOf(e) > at) ?? waiting[0];
  return { exercise: next.id, rest: section.exercises.every((e) => count(e.id) >= round) && waiting.length === section.exercises.length };
}

/** Changes the target. XP, rank and streak stay. It starts tomorrow if today's training is already done. */
export function switchPhysique(s: State, id: PhysiqueId): State {
  if (id === s.physique) return s;
  const later = !!finishedWorkout(s.day) || (s.day.kind !== 'gym' && (s.day.walk || s.day.jog || s.day.steps));
  // The picked days only carry over when the new split has the same number of workouts.
  const workoutDays = s.workoutDays?.length === physiqueOf(id).splits.length ? s.workoutDays : null;
  const n: State = { ...s, physique: id, split: 0, planDay: later ? -1 : 0, workoutDays };
  return later ? n : refitToday(n);
}
/** The end of setup. */
export const beginGame = (s: State, id: PhysiqueId): State => ({ ...refitToday(switchPhysique(s, id)), phase: 'app' });
export const toggleHabit = (s: State, habit: Habit): State =>
  checkRankUp({ ...s, day: { ...s.day, [habit]: !s.day[habit] } });
/** Apple Health counted enough steps. Unlike a tap, this never unticks. */
export const reachSteps = (s: State): State =>
  (s.phase !== 'app' || s.paused || s.day.steps ? s : checkRankUp({ ...s, day: { ...s.day, steps: true } }));
export const finishPenalty = (s: State): State =>
  checkRankUp({ ...s, skips: 0, day: { ...s.day, penaltyDone: true } });

/** Sick or injured: missions, penalties and rank drops all stop. */
export const pause = (s: State): State =>
  ({ ...s, paused: true, penaltyDue: false, day: { ...s.day, off: true } });
export const resume = (s: State): State => ({ ...s, paused: false });

/** Settles the current day and opens the next one. */
export function nextDay(s: State): State {
  const n: State = {
    ...s, xp: totalXp(s), counters: liveCounters(s), today: addDays(s.today, 1), split: splitAfterToday(s),
  };
  if (!s.paused) { n.cycle = s.cycle + 1; n.planDay = s.planDay + 1; }
  n.day = emptyDay(s.paused, kindOn(n, n.today));
  if (s.day.off) return n;

  if (penaltyOpen(s)) {
    const lost = Math.min(SKIP_XP_LOSS, n.xp);
    const before: Notice = s.notice ?? { skipped: 0, xpLost: 0, streakLost: 0, rankBefore: s.rank, rankAfter: s.rank };
    n.xp -= lost;
    n.skips = s.skips + 1;
    n.streak = 0;
    n.clears = 0;
    if (n.skips >= SKIPS_PER_RANK_DROP) {
      n.rank = Math.max(0, s.rank - 1);
      n.skips = 0;
    }
    n.notice = {
      ...before, skipped: before.skipped + 1, xpLost: before.xpLost + lost,
      streakLost: Math.max(before.streakLost, s.streak), rankAfter: n.rank,
    };
  }
  const cleared = dayCleared(s);
  if (cleared) {
    n.streak += 1;
    n.clears = s.day.rankedUp ? 0 : n.clears + 1;
  }
  // Rest days are optional: clearing one counts, and leaving it costs nothing.
  // The first day is free, because the player may have joined late in the evening.
  n.penaltyDue = !cleared && s.day.kind !== 'rest' && s.cycle > 0;
  return n;
}

/**
 * Moves the game forward to the given date, one day at a time.
 * `finish` can add steps the app didn't see to each day, before that day is judged.
 */
export function catchUp(s: State, today: string, finish = (day: State) => day): State {
  if (s.phase !== 'app') return s.today === today ? s : { ...s, today };
  let n = s;
  while (n.today < today) n = nextDay(finish(n));
  return finish(n);
}

/** Brings progress saved by an older version up to date. */
export function migrate(saved: any): State | null {
  if (saved?.version === 3) return saved;
  // Version 2 counted a fixed week from the day the physique was started.
  if (saved?.version === 2) return refitToday({ ...saved, version: 3, workoutDays: null });
  if (saved?.version !== 1) return null;
  const physique: PhysiqueId = 'scholar-warrior';
  const sets = Object.fromEntries(Object.entries(saved.day.sets).map(([k, n]) => [`${physique}:${k}`, n as number]));
  const { week } = physiqueOf(physique);
  return migrate({
    ...saved, version: 2, physique, planDay: saved.cycle,
    day: { ...saved.day, sets, jog: false, kind: week[saved.cycle % week.length] },
  });
}
