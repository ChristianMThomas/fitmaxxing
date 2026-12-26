import { exercisesOf, setsOf, SPLITS } from '../data/plan.ts';

// All the game rules live here as plain functions, so they can be tested without a phone.

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'] as const;
export const XP = { workout: 60, steps: 25, stretch: 15, walk: 25 };
export const SKIP_XP_LOSS = 30;
export const SKIPS_PER_RANK_DROP = 3;
export const CLEARS_PER_RANK_UP = 7;
/** Seven day pattern, counted from the day the player starts: 4 gym days and 3 rest days. */
const GYM_PATTERN = [true, true, false, true, true, false, false];

export type Stats = { height: number; weight: number; age: number; lifting: 0 | 1 | 2; metric: boolean };
export type Counters = { strength: number; stamina: number; agility: number };
export type Habit = 'steps' | 'stretch' | 'walk';
export type Day = {
  /** Sets done, keyed by "split:exercise". */
  sets: Record<string, number>;
  steps: boolean;
  stretch: boolean;
  walk: boolean;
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
  version: 1;
  phase: 'opening' | 'stats' | 'physique' | 'app';
  name: string;
  stats: Stats;
  /** Local date, YYYY-MM-DD. */
  today: string;
  /** Days added by the "Skip to tomorrow" test tool. */
  dayOffset: number;
  cycle: number;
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

export const emptyDay = (off = false): Day => ({
  sets: {}, steps: false, stretch: false, walk: false, penaltyDone: false, off, rankedUp: false,
});

export const newGame = (today: string): State => ({
  version: 1, phase: 'opening', name: '',
  stats: { height: 70, weight: 165, age: 24, lifting: 1, metric: false },
  today, dayOffset: 0, cycle: 0, split: 0, day: emptyDay(),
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

export const setKey = (split: number, id: string) => `${split}:${id}`;
export const setsDone = (day: Day, split: number, id: string) => day.sets[setKey(split, id)] ?? 0;
export const splitSetsDone = (day: Day, split: number) =>
  exercisesOf(split).reduce((n, e) => n + setsDone(day, split, e.id), 0);
/** The split finished today, or -1. */
export const finishedSplit = (day: Day): number =>
  SPLITS.findIndex((_, i) => splitSetsDone(day, i) >= setsOf(i));

export const isGymDay = (s: State) => GYM_PATTERN[s.cycle % GYM_PATTERN.length];

export function missions(s: State): Mission[] {
  const d = s.day;
  const finished = finishedSplit(d);
  const stretch: Mission = {
    id: 'stretch', title: 'Stretch for 5 minutes', sub: 'Tick it when you are done', xp: XP.stretch, done: d.stretch,
  };
  if (!isGymDay(s)) {
    const rest: Mission[] = [
      { id: 'walk', title: 'Easy 10 minute walk', sub: 'Rest day, keep it light', xp: XP.walk, done: d.walk },
      stretch,
    ];
    // Training on a rest day is optional, and still counts when it happens.
    if (finished >= 0) {
      rest.unshift({ id: 'workout', title: `${SPLITS[finished].name} workout`, sub: 'Bonus workout', xp: XP.workout, done: true });
    }
    return rest;
  }
  const split = finished >= 0 ? finished : s.split;
  return [
    {
      id: 'workout', title: `${SPLITS[split].name} workout`,
      sub: `Day ${split + 1}, ${splitSetsDone(d, split)} of ${setsOf(split)} sets`, xp: XP.workout, done: finished >= 0,
    },
    { id: 'steps', title: 'Walk 10,000 steps', sub: 'In the morning, ticked by hand for now', xp: XP.steps, done: d.steps },
    stretch,
  ];
}

export const dayXp = (s: State) => missions(s).reduce((n, m) => n + (m.done ? m.xp : 0), 0);
export const dayCleared = (s: State) => missions(s).every((m) => m.done);
export const penaltyOpen = (s: State) => s.penaltyDue && !s.day.penaltyDone && !s.paused;
export const totalXp = (s: State) => s.xp + dayXp(s);
export const liveStreak = (s: State) => s.streak + (dayCleared(s) && !s.day.off ? 1 : 0);

const done = (s: State, id: Mission['id']) => (missions(s).some((m) => m.id === id && m.done) ? 1 : 0);
export const liveCounters = (s: State): Counters => ({
  strength: s.counters.strength + done(s, 'workout'),
  stamina: s.counters.stamina + done(s, 'steps') + done(s, 'walk'),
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

export function setSets(s: State, split: number, id: string, n: number): State {
  const exercise = exercisesOf(split).find((e) => e.id === id);
  if (!exercise) return s;
  const count = Math.max(0, Math.min(exercise.sets, n));
  return checkRankUp({ ...s, day: { ...s.day, sets: { ...s.day.sets, [setKey(split, id)]: count } } });
}
export const toggleHabit = (s: State, habit: Habit): State =>
  checkRankUp({ ...s, day: { ...s.day, [habit]: !s.day[habit] } });
export const finishPenalty = (s: State): State =>
  checkRankUp({ ...s, skips: 0, day: { ...s.day, penaltyDone: true } });

/** Sick or injured: missions, penalties and rank drops all stop. */
export const pause = (s: State): State =>
  ({ ...s, paused: true, penaltyDue: false, day: { ...s.day, off: true } });
export const resume = (s: State): State => ({ ...s, paused: false });

/** Settles the current day and opens the next one. */
export function nextDay(s: State): State {
  const n: State = {
    ...s, xp: totalXp(s), counters: liveCounters(s), today: addDays(s.today, 1), day: emptyDay(s.paused),
  };
  const finished = finishedSplit(s.day);
  if (finished >= 0) n.split = (finished + 1) % SPLITS.length;
  if (!s.paused) n.cycle = s.cycle + 1;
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
  // The first day is free, because the player may have joined late in the evening.
  n.penaltyDue = !cleared && s.cycle > 0;
  return n;
}

/** Moves the game forward to the given date, one day at a time. */
export function catchUp(s: State, today: string): State {
  if (s.phase !== 'app') return s.today === today ? s : { ...s, today };
  let n = s;
  while (n.today < today) n = nextDay(n);
  return n;
}
