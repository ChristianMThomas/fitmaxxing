import { ex } from '../types.ts';
import {
  absAfterWorkout, abWheel, archerPushUps, barbellSquats, boxJumps, diamondPushUps, dips, everyDay, ezBarCurl,
  lateralRaise, pikePushUps, pullUps, romanianDeadlift, shoulderPress, woodchopper,
} from '../moves.ts';
import type { Physique, Split } from '../types.ts';

// The 4 day split Christian approved on 2026-12-26. Exercises, sets and reps are the approved ones.
// The "muscles" and "steps" text is a draft to be checked by a trainer.

const splits: Split[] = [
  {
    name: 'Shoulders and arms',
    maps: ['delts', 'biceps'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          shoulderPress({ name: 'Dumbbell shoulder press' }),
          lateralRaise({ name: 'Lateral raises' }),
          ezBarCurl({ name: 'EZ-bar curls' }),
          dips(),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
  {
    name: 'Back and core',
    maps: ['lats', 'abs'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          pullUps({ id: 'weighted-pull-ups', name: 'Weighted pull-ups' }),
          ex('dumbbell-row', 'Single-arm dumbbell rows', 'row', 'Lats, middle back, biceps', [
            'Put one hand and knee on a bench with your back flat.',
            'Pull the dumbbell toward your hip, elbow close to your side.',
            'Lower it slowly. Do all 10, then switch arms.',
          ], { reps: '10 / arm', label: '3 x 10 / arm' }),
          ex('tuck-front-lever', 'Tuck front lever holds', 'lats', 'Lats, abs, grip', [
            'Hang from the bar with straight arms and pull your knees to your chest.',
            'Lean back until your back is level with the floor.',
            'Hold still with your arms straight until the timer ends.',
          ], { hold: 15, reps: '15 sec', label: '3 x 15 seconds' }),
          woodchopper({ name: 'Cable woodchoppers' }),
          abWheel({ name: 'Ab wheel rollouts' }),
          ex('hollow-hold', 'Hollow body holds', 'abs', 'Abs, hip flexors', [
            'Lie on your back and press your lower back into the floor.',
            'Lift your shoulders and legs just off the floor, arms overhead.',
            'Hold still. Raise your legs higher if your lower back lifts.',
          ], { hold: 30, reps: '30 sec', label: '3 x 30 seconds' }),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
  {
    name: 'Legs and core',
    maps: ['quads', 'hams'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          boxJumps(),
          barbellSquats(),
          romanianDeadlift({ name: 'Romanian deadlifts' }),
          ex('farmers-carry', "Farmer's carries", 'forearm', 'Grip, forearms, core, upper back', [
            'Pick up a heavy dumbbell in each hand with your back flat.',
            'Stand tall and walk with short, steady steps.',
            'Keep your core tight and don’t lean. Set the weights down with bent knees.',
          ], { hold: 40, timer: 'carry', reps: '40 sec', label: '3 x 40 seconds' }),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
  {
    name: 'Arms, chest and shoulders',
    maps: ['biceps', 'chest'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          ex('chin-ups', 'Chin-ups', 'biceps', 'Biceps, lats', [
            'Hang with your palms facing you, hands shoulder width apart.',
            'Pull up until your chin clears the bar.',
            'Lower all the way down under control.',
          ]),
          archerPushUps(),
          diamondPushUps(),
          pikePushUps(),
          ex('hammer-curls', 'Hammer curls', 'biceps', 'Biceps, forearms', [
            'Hold the dumbbells by your sides with your palms facing in.',
            'Curl up without turning your wrists or swinging.',
            'Lower slowly until your arms are straight.',
          ]),
        ],
      },
      absAfterWorkout,
      everyDay,
    ],
  },
];

export const precisionSoldier: Physique = {
  id: 'precision-soldier',
  name: 'Precision Soldier',
  look: 'Lean and hard, more muscle than it looks',
  focus: 'Core, arms and shoulders',
  reach: 'Reachable',
  goal: { heights: [65, 65], pounds: [135, 145] },
  calories: 2400,
  week: ['gym', 'gym', 'rest', 'gym', 'gym', 'jog', 'rest'],
  dailySteps: true,
  cardio: '10,000 steps a day, one easy jog a week',
  splits,
  body: { s: 0.97, w: 0.8, a: 1.12, l: 0.9, zones: ['abs', 'arms', 'sh'] },
};
