import type { ClipKey, MapKey, PhysiqueId } from '../data/types';

export const MAPS: Record<MapKey, number> = {
  abs: require('../../assets/maps/abs.jpg'),
  biceps: require('../../assets/maps/biceps.jpg'),
  chest: require('../../assets/maps/chest.jpg'),
  delts: require('../../assets/maps/delts.jpg'),
  forearm: require('../../assets/maps/forearm.jpg'),
  hams: require('../../assets/maps/hams.jpg'),
  lats: require('../../assets/maps/lats.jpg'),
  low: require('../../assets/maps/low.jpg'),
  lower: require('../../assets/maps/lower.jpg'),
  mid: require('../../assets/maps/mid.jpg'),
  obl: require('../../assets/maps/obl.jpg'),
  quads: require('../../assets/maps/quads.jpg'),
  rear: require('../../assets/maps/rear.jpg'),
  row: require('../../assets/maps/row.jpg'),
  traps: require('../../assets/maps/traps.jpg'),
  triceps: require('../../assets/maps/triceps.jpg'),
  upper: require('../../assets/maps/upper.jpg'),
  d1: require('../../assets/maps/d1.jpg'),
  d2: require('../../assets/maps/d2.jpg'),
  d4: require('../../assets/maps/d4.jpg'),
};

/** To add a clip: put the .mp4 and a first-frame .jpg here, then set `clip` on the exercise. */
export const CLIPS: Record<ClipKey, { video: number; poster: number }> = {
  curl: { video: require('../../assets/clips/curl.mp4'), poster: require('../../assets/clips/curl.jpg') },
  deadhang: { video: require('../../assets/clips/deadhang.mp4'), poster: require('../../assets/clips/deadhang.jpg') },
  dips: { video: require('../../assets/clips/dips.mp4'), poster: require('../../assets/clips/dips.jpg') },
  legraise: { video: require('../../assets/clips/legraise.mp4'), poster: require('../../assets/clips/legraise.jpg') },
  pullup: { video: require('../../assets/clips/pullup.mp4'), poster: require('../../assets/clips/pullup.jpg') },
  'incline-bench-press': { video: require('../../assets/clips/incline-bench-press.mp4'), poster: require('../../assets/clips/incline-bench-press.jpg') },
  'decline-cable-fly': { video: require('../../assets/clips/decline-cable-fly.mp4'), poster: require('../../assets/clips/decline-cable-fly.jpg') },
  'horizontal-cable-fly': { video: require('../../assets/clips/horizontal-cable-fly.mp4'), poster: require('../../assets/clips/horizontal-cable-fly.jpg') },
  'ez-bar-curl-reverse': { video: require('../../assets/clips/ez-bar-curl-reverse.mp4'), poster: require('../../assets/clips/ez-bar-curl-reverse.jpg') },
  'preacher-curl': { video: require('../../assets/clips/preacher-curl.mp4'), poster: require('../../assets/clips/preacher-curl.jpg') },
  'triceps-extension': { video: require('../../assets/clips/triceps-extension.mp4'), poster: require('../../assets/clips/triceps-extension.jpg') },
  'ez-bar-curl-wide': { video: require('../../assets/clips/ez-bar-curl-wide.mp4'), poster: require('../../assets/clips/ez-bar-curl-wide.jpg') },
  'push-up': { video: require('../../assets/clips/push-up.mp4'), poster: require('../../assets/clips/push-up.jpg') },
  'weighted-decline-sit-up': { video: require('../../assets/clips/weighted-decline-sit-up.mp4'), poster: require('../../assets/clips/weighted-decline-sit-up.jpg') },
  'cable-woodchopper': { video: require('../../assets/clips/cable-woodchopper.mp4'), poster: require('../../assets/clips/cable-woodchopper.jpg') },
  'ab-wheel-rollout': { video: require('../../assets/clips/ab-wheel-rollout.mp4'), poster: require('../../assets/clips/ab-wheel-rollout.jpg') },
  'dragon-fly': { video: require('../../assets/clips/dragon-fly.mp4'), poster: require('../../assets/clips/dragon-fly.jpg') },
  'cable-crunch': { video: require('../../assets/clips/cable-crunch.mp4'), poster: require('../../assets/clips/cable-crunch.jpg') },
  'bicycle-crunch': { video: require('../../assets/clips/bicycle-crunch.mp4'), poster: require('../../assets/clips/bicycle-crunch.jpg') },
};
/** Character pictures. A physique without one shows the body outline. */
export const CHARACTERS: Partial<Record<PhysiqueId, number>> = {
  'lightning-striker': require('../../assets/character/lightning-hunter.jpg'),
  'precision-soldier': require('../../assets/character/precision-soldier.jpg'),
  'scholar-warrior': require('../../assets/character/scholar.jpg'),
};

const front = require('../../assets/maps/front-blank.jpg') as number;
const back = require('../../assets/maps/back-blank.jpg') as number;
const arm = require('../../assets/maps/arm-blank.jpg') as number;
const leg = require('../../assets/maps/leg-blank.jpg') as number;
/** The unlit drawing under each lit map, so the light can fade in. */
export const BLANKS: Record<MapKey, number> = {
  abs: front, chest: front, delts: front, lower: front, mid: front, obl: front, upper: front, d1: front, d4: front,
  lats: back, low: back, rear: back, row: back, traps: back, triceps: back, d2: back,
  forearm: require('../../assets/maps/forearm-blank.jpg') as number,
  biceps: arm, hams: leg, quads: leg,
};
