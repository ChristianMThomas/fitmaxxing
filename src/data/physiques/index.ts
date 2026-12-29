import type { Exercise, Physique, PhysiqueId, Section } from '../types.ts';
import { lightningStriker } from './lightning-striker.ts';
import { precisionSoldier } from './precision-soldier.ts';
import { scholarWarrior } from './scholar-warrior.ts';

/** Every physique with a finished plan, shortest tier first. Add new ones here. */
export const PHYSIQUES: Physique[] = [lightningStriker, precisionSoldier, scholarWarrior];
export const PLANNED_TOTAL = 15;

export const physiqueOf = (id: PhysiqueId): Physique => PHYSIQUES.find((p) => p.id === id) ?? scholarWarrior;
export const exercisesOf = (id: PhysiqueId, split: number): Exercise[] =>
  physiqueOf(id).splits[split].sections.flatMap((s) => s.exercises);
export const setsOf = (id: PhysiqueId, split: number): number =>
  exercisesOf(id, split).reduce((n, e) => n + e.sets, 0);
export const sectionOf = (id: PhysiqueId, split: number, exercise: string): Section | undefined =>
  physiqueOf(id).splits[split].sections.find((s) => s.exercises.some((e) => e.id === exercise));

/** How many inches a player is outside the heights a physique is made for. 0 means they fit. */
const heightGap = (p: Physique, height: number): number =>
  Math.max(p.goal.heights[0] - height, height - p.goal.heights[1], 0);

/** The goal weight range for a player's own height, in pounds. */
export const goalAt = (p: Physique, height: number): [number, number] => {
  const [min, max] = p.goal.heights;
  const scale = (height / Math.min(Math.max(height, min), max)) ** 2;
  return [p.goal.pounds[0] * scale, p.goal.pounds[1] * scale];
};

/** The physique made for the closest height. When several are as close, the goal weight nearest the player's weight now wins. */
export function recommend(height: number, weight: number): PhysiqueId {
  const closest = Math.min(...PHYSIQUES.map((p) => heightGap(p, height)));
  const fits = PHYSIQUES.filter((p) => heightGap(p, height) === closest);
  const weightGap = (p: Physique) => { const [lo, hi] = goalAt(p, height); return Math.abs((lo + hi) / 2 - weight); };
  return fits.reduce((a, b) => (weightGap(b) < weightGap(a) ? b : a)).id;
}
