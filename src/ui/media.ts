import type { ClipKey, MapKey } from '../data/plan';

export const MAPS: Record<MapKey, number> = {
  abs: require('../../assets/maps/abs.jpg'),
  biceps: require('../../assets/maps/biceps.jpg'),
  chest: require('../../assets/maps/chest.jpg'),
  delts: require('../../assets/maps/delts.jpg'),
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

/** To add a clip: put the .mp4 and a first-frame .jpg here, then set `clip` on the exercise in plan.ts. */
export const CLIPS: Record<ClipKey, { video: number; poster: number }> = {
  curl: { video: require('../../assets/clips/curl.mp4'), poster: require('../../assets/clips/curl.jpg') },
  legraise: { video: require('../../assets/clips/legraise.mp4'), poster: require('../../assets/clips/legraise.jpg') },
  pullup: { video: require('../../assets/clips/pullup.mp4'), poster: require('../../assets/clips/pullup.jpg') },
};
export const SCHOLAR = {
  video: require('../../assets/character/scholar-turn.mp4') as number,
  poster: require('../../assets/character/scholar.jpg') as number,
};

const front = require('../../assets/maps/front-blank.jpg') as number;
const back = require('../../assets/maps/back-blank.jpg') as number;
const arm = require('../../assets/maps/arm-blank.jpg') as number;
const leg = require('../../assets/maps/leg-blank.jpg') as number;
/** The unlit drawing under each lit map, so the light can fade in. */
export const BLANKS: Record<MapKey, number> = {
  abs: front, chest: front, delts: front, lower: front, mid: front, obl: front, upper: front, d1: front, d4: front,
  lats: back, low: back, rear: back, row: back, traps: back, triceps: back, d2: back,
  biceps: arm, hams: leg, quads: leg,
};
