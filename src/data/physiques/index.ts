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

/** The goal weight range for a player's own height, in pounds. */
export const goalAt = (p: Physique, height: number): [number, number] => {
  const scale = (height / p.goal.at) ** 2;
  return [p.goal.pounds[0] * scale, p.goal.pounds[1] * scale];
};

/** Height picks the tier, then the goal weight closest to the player's weight now picks the physique. */
export function recommend(height: number, weight: number): PhysiqueId {
  const tier = PHYSIQUES.filter((p) => (height < 67) === (p.goal.at < 67));
  const gap = (p: Physique) => { const [lo, hi] = goalAt(p, height); return Math.abs((lo + hi) / 2 - weight); };
  return tier.reduce((a, b) => (gap(b) < gap(a) ? b : a)).id;
}
