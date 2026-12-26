import type { Exercise, Physique, PhysiqueId, Section } from '../types.ts';
import { lightningStriker } from './lightning-striker.ts';
import { scholarWarrior } from './scholar-warrior.ts';

/** Every physique with a finished plan, shortest tier first. Add new ones here. */
export const PHYSIQUES: Physique[] = [lightningStriker, scholarWarrior];
export const PLANNED_TOTAL = 15;

export const physiqueOf = (id: PhysiqueId): Physique => PHYSIQUES.find((p) => p.id === id) ?? scholarWarrior;
export const exercisesOf = (id: PhysiqueId, split: number): Exercise[] =>
  physiqueOf(id).splits[split].sections.flatMap((s) => s.exercises);
export const setsOf = (id: PhysiqueId, split: number): number =>
  exercisesOf(id, split).reduce((n, e) => n + e.sets, 0);
export const sectionOf = (id: PhysiqueId, split: number, exercise: string): Section | undefined =>
  physiqueOf(id).splits[split].sections.find((s) => s.exercises.some((e) => e.id === exercise));

/** Height picks the tier. Weight will matter once a tier has more than one finished physique. */
export const recommend = (height: number): PhysiqueId => (height < 67 ? 'lightning-striker' : 'scholar-warrior');
