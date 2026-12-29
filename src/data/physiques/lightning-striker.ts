import { ex } from '../types.ts';
import {
  absAfterWorkout, archerPushUps, barbellSquats, boxJumps, diamondPushUps, dips, everyDay, pikePushUps, pullUps,
} from '../moves.ts';
import type { Physique, Split } from '../types.ts';

// The 3 day split Christian approved on 2026-12-26. Exercises, sets and reps are the approved ones.
// The "muscles" and "steps" text is a draft to be checked by a trainer.

const TO_FAILURE = { reps: 'Failure', label: '3 x failure' };
const ALTERNATING = { sets: 4, perSet: ['10', 'Failure', '10', 'Failure'], label: '10, failure, 10, failure' };
const ONCE = { sets: 1, label: '1 x 10' };

const splits: Split[] = [
  {
    name: 'Shoulders, back and arms',
    maps: ['delts', 'lats'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          ex('three-way-raise', 'Dumbbell three-way raise', 'delts', 'Front, side and rear shoulders', [
            'Use light dumbbells. Raise them to the front, then out to the sides.',
            'Hinge forward and open your arms wide. All three moves make one set, 10 of each.',
            'On failure sets, stop when your form breaks.',
          ], ALTERNATING),
          pikePushUps(ALTERNATING),
          pullUps(TO_FAILURE),
          ex('inverted-rows', 'Inverted rows', 'row', 'Middle back, lats, biceps', [
            'Hang under a low bar with your body in one straight line.',
            'Pull your chest up to the bar.',
            'Lower slowly. Bend your knees to make it easier.',
          ], TO_FAILURE),
          ex('bicep-curls', 'Bicep curls', 'biceps', 'Biceps', [
            'Stand tall with your elbows close to your sides.',
            'Curl the weight up without swinging your back.',
            'Lower it slowly until your arms are straight.',
          ], TO_FAILURE),
        ],
      },
      {
        title: 'Push-up circuit',
        circuit: true,
        exercises: [
          diamondPushUps(ONCE),
          ex('close-grip-push-ups', 'Close-grip push-ups', 'triceps', 'Triceps, chest', [
            'Set your hands under your shoulders.',
            'Lower with your elbows tucked against your sides.',
            'Push up until your arms are straight.',
          ], ONCE),
          ex('pseudo-planche-push-ups', 'Pseudo-planche push-ups', 'delts', 'Front shoulders, chest, triceps', [
            'Set your hands by your lower ribs, fingers turned out.',
            'Lean your shoulders forward past your hands and lower down.',
            'Push up and keep the lean. If your wrists hurt, do regular push-ups.',
          ], ONCE),
          ex('reverse-hand-push-ups', 'Reverse-hand push-ups', 'triceps', 'Triceps, chest, some biceps', [
            'Turn your hands so your fingers point toward your feet.',
            'Lower slowly with your elbows close to your sides.',
            'Push up gently. If your wrists hurt, do regular push-ups.',
          ], ONCE),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
  {
    name: 'Legs',
    maps: ['quads', 'abs'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          boxJumps(),
          barbellSquats(),
          ex('split-squats', 'Bulgarian split squats', 'quads', 'Quads, glutes', [
            'Stand a big step in front of a bench and rest your back foot on it.',
            'Lower straight down until your front thigh is about level.',
            'Push up through your front heel. Do all 10, then switch legs.',
          ], { reps: '10 / leg', label: '3 x 10 / leg' }),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
  {
    name: 'Calisthenics and chest',
    maps: ['chest', 'abs'],
    sections: [
      {
        title: 'Circuit 1',
        circuit: true,
        exercises: [
          pikePushUps(),
          ex('push-ups', 'Push-ups', 'chest', 'Chest, shoulders, triceps', [
            'Set your hands just wider than your shoulders, body in one line.',
            'Lower until your chest is close to the floor.',
            'Push up without letting your hips sag.',
          ], { clip: 'push-up' }),
          pullUps(),
          dips(),
        ],
      },
      {
        title: 'Circuit 2',
        circuit: true,
        exercises: [
          archerPushUps(),
          ex('v-sits', 'V sits', 'abs', 'Abs, hip flexors', [
            'Lie flat with your arms stretched out behind your head.',
            'Lift your legs and chest together to make a V.',
            'Lower slowly and keep your lower back under control.',
          ]),
          ex('dead-hangs', 'Dead hangs', 'forearm', 'Grip, forearms, shoulders', [
            'Hang from the bar with your hands about shoulder width.',
            'Keep your shoulders active and your body still.',
            'Breathe slowly until the timer ends.',
          ], { hold: 30, reps: '30 sec', label: '3 x 30 seconds', clip: 'deadhang' }),
          ex('l-sits', 'L sits', 'abs', 'Abs, hip flexors, triceps', [
            'Push down on bars or the floor with straight arms.',
            'Lift your legs straight out in front of you.',
            'Hold still. Bend your knees to make it easier.',
          ], { hold: 30, reps: '30 sec', label: '3 x 30 seconds' }),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
];

export const lightningStriker: Physique = {
  // The old name stays as the id, because saved progress uses it.
  id: 'lightning-striker',
  name: 'Lightning Hunter',
  look: 'Slimmest, light and quick',
  focus: 'Shoulders and abs',
  reach: 'Reachable',
  goal: { heights: [65, 65], pounds: [125, 135] },
  calories: 2200,
  week: ['gym', 'rest', 'gym', 'rest', 'gym', 'jog', 'rest'],
  dailySteps: true,
  cardio: '10,000 steps a day, one easy jog a week',
  splits,
  body: { s: 0.86, w: 0.8, a: 0.78, l: 0.82, zones: ['sh', 'abs'] },
};
