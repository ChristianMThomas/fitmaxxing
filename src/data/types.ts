export type MapKey =
  | 'abs' | 'biceps' | 'chest' | 'delts' | 'forearm' | 'hams' | 'lats' | 'low' | 'lower' | 'mid'
  | 'obl' | 'quads' | 'rear' | 'row' | 'traps' | 'triceps' | 'upper' | 'd1' | 'd2' | 'd4';
export type ClipKey = 'curl' | 'deadhang' | 'dips' | 'legraise' | 'pullup'
  | 'incline-bench-press'
  | 'decline-cable-fly'
  | 'horizontal-cable-fly'
  | 'ez-bar-curl-reverse'
  | 'preacher-curl'
  | 'triceps-extension'
  | 'ez-bar-curl-wide'
  | 'push-up'
  | 'weighted-decline-sit-up'
  | 'cable-woodchopper'
  | 'ab-wheel-rollout'
  | 'dragon-fly'
  | 'cable-crunch'
  | 'bicycle-crunch';

export type Exercise = {
  id: string;
  name: string;
  /** Total sets. With grips, this is split evenly between them. */
  sets: number;
  /** Shown on each set box. */
  reps: string;
  /** When sets differ, one entry per set. Replaces `reps`. */
  perSet?: string[];
  /** Seconds to hold. The app then counts each set down. */
  hold?: number;
  /** What the timer is for. A hold, unless this says otherwise. */
  timer?: 'carry';
  /** Shown in the list, for example "3 x 10". */
  label: string;
  grips?: string[];
  map: MapKey;
  /** Leave out until a clip with correct form exists. The app then shows "Video coming". */
  clip?: ClipKey;
  /** With grips, one entry per grip, null where the clip is still to come. Replaces `clip`. */
  gripClips?: (ClipKey | null)[];
  muscles: string;
  steps: [string, string, string];
};
export type Section = {
  title: string;
  exercises: Exercise[];
  /** One set of each exercise back to back, then rest. Every exercise needs the same number of sets. */
  circuit?: boolean;
  /** Shows the 10,000 steps row at the top of this section. */
  steps?: boolean;
};
export type Split = { name: string; maps: MapKey[]; sections: Section[] };
export type DayKind = 'gym' | 'rest' | 'jog';
export type Zone = 'abs' | 'arms' | 'back' | 'chest' | 'legs' | 'sh';
export type PhysiqueId = 'lightning-striker' | 'precision-soldier' | 'scholar-warrior';

export type Physique = {
  id: PhysiqueId;
  name: string;
  look: string;
  focus: string;
  reach: string;
  /**
   * Goal weight range in pounds, for players within these heights in inches. Shorter and taller players get it
   * scaled to their height. Not advice.
   */
  goal: { heights: [number, number]; pounds: [number, number] };
  /** A set number for every player, if Christian has chosen one. */
  calories?: number;
  /** The suggested week, Monday first. Players can pick their own workout days, one for each split. */
  week: DayKind[];
  /** Steps are a mission on rest days too, not only gym days. */
  dailySteps: boolean;
  cardio: string;
  splits: Split[];
  /** Proportions for the body outline, used when there is no character picture. */
  body: { s: number; w: number; a: number; l: number; zones: Zone[] };
};

/** An exercise with the usual 3 x 10, unless `o` says otherwise. */
export const ex = (
  id: string, name: string, map: MapKey, muscles: string, steps: [string, string, string], o: Partial<Exercise> = {},
): Exercise => ({ id, name, map, muscles, steps, sets: 3, reps: '10', label: '3 x 10', ...o });
