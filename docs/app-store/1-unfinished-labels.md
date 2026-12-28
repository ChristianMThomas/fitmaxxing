# Plan 1: remove the unfinished labels

**Agent:** `interface-builder`. **Round:** 1. **Depends on:** nothing.

## Why

Apple rejects apps with "placeholder text" and "temporary content" ([guideline 2.1](https://developer.apple.com/app-store/review/guidelines/#performance)). 45 of the 51 exercises say "Video coming".

No new videos are needed. The lit muscle map and the written steps are already a finished screen.

## Files you may change

`src/screens/Workout.tsx`, `src/screens/Setup.tsx`, `src/game/engine.ts` (mission text only), `src/data/physiques/index.ts`, `src/data/types.ts` (the comment only).

## Steps

1. **`src/screens/Workout.tsx`, `ExerciseScreen`:** remove the "Video coming" badge. Exercises with a clip keep the Clip and Muscles switch. The others show only the lit map.
2. **`src/screens/Workout.tsx`, `WorkoutList`:** change "10,000, ticked by hand for now" to "10,000, tick it when you are done". If `package.json` lists `@kingstinct/react-native-healthkit`, this text is the fallback in `steps?.text ?? '...'`. Change only the fallback and keep the rest of the line.
3. **`src/game/engine.ts`, `missions`:** change the steps text to "Every day, tick it when you are done" and "In the morning, tick it when you are done".
4. **`src/screens/Setup.tsx`, `PhysiqueScreen`:** keep "Goal weight is a rough estimate." and remove the sentence about more physiques coming later. Then remove `PLANNED_TOTAL`, which nothing else uses.
5. **`src/data/types.ts`:** update the comment on `clip`, which still mentions "Video coming".
6. Search `src/` for other unfinished text: "coming", "soon", "for now", "beta", "todo", "test". The "Test tools" box in `Profile.tsx` is fine, because it only appears in development builds. Report anything else instead of changing it.

Don't change game rules, exercises, sets or XP.

## Done when

- [ ] No player can see "Video coming", "coming later" or "for now"
- [ ] An exercise without a clip shows its map with no empty gap or badge
- [ ] An exercise with a clip still switches between Clip and Muscles
- [ ] Checked in `npm run web` at iPhone size, for all three physiques
- [ ] `npm test` and `npm run typecheck` pass
