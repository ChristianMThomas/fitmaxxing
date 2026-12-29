import { ex } from '../types.ts';
import { abWheel, ezBarCurl, lateralRaise, romanianDeadlift, shoulderPress, woodchopper } from '../moves.ts';
import type { Physique, Section, Split } from '../types.ts';

// Christian's own 4 day split. Exercises, sets and reps are his.
// The "muscles" and "steps" text is a draft to be checked by a trainer.

const everyGymDay: Section = {
  title: 'Every gym day',
  steps: true,
  exercises: [
    ex('pull-ups', 'Pull-ups', 'lats', 'Lats, upper back, biceps', [
      'Hang with your hands a little wider than your shoulders.',
      'Pull your elbows down until your chin clears the bar.',
      'Lower all the way down under control.',
    ], { clip: 'pullup' }),
  ],
};

const abFinisher: Section = {
  title: 'Ab finisher',
  exercises: [
    ex('dragon-flies', 'Dragon flies', 'abs', 'Abs, hip flexors', [
      'Lie on a bench and hold it firmly behind your head.',
      'Lift your body in one straight line, resting on your upper back.',
      'Lower slowly. Bend your knees if your lower back arches.',
    ], { clip: 'dragon-fly' }),
    ex('side-crunches', 'Bicycle crunches', 'obl', 'Obliques, abs', [
      'Lie on your back with your hands by your head and your knees up.',
      'Crunch up and turn one elbow toward the opposite knee.',
      'Come back down with control, then turn the other elbow to the other knee.',
    ], { reps: '33', label: '3 x 33', clip: 'bicycle-crunch' }),
    ex('cable-crunches', 'Cable crunches', 'abs', 'Abs', [
      'Kneel facing the cable and hold the rope beside your head.',
      'Curl your ribs down toward your hips. Keep your hips still.',
      'Come back up slowly until your abs stretch.',
    ], { reps: '12-15', label: '3 x 12-15', clip: 'cable-crunch' }),
  ],
};

const splits: Split[] = [
  {
    name: 'Chest and arms',
    maps: ['d1'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          ex('incline-bench', 'Incline bench press', 'upper', 'Upper chest, front shoulders, triceps', [
            'Lie back on a low incline with your feet flat and shoulder blades squeezed together.',
            'Lower the bar to your upper chest with your elbows slightly tucked.',
            'Press up until your arms are straight. Use a spotter or safety arms.',
          ], { clip: 'incline-bench-press' }),
          ex('decline-fly', 'Decline cable fly', 'lower', 'Lower chest', [
            'Set the pulleys high and step forward with a slight bend in your elbows.',
            'Sweep your hands down and together in front of your hips.',
            'Open back up slowly until you feel your chest stretch.',
          ], { clip: 'decline-cable-fly' }),
          ex('horizontal-fly', 'Horizontal cable fly', 'mid', 'Middle chest', [
            'Set the pulleys at chest height and step forward, elbows slightly bent.',
            'Bring your hands together straight in front of your chest.',
            'Open back up slowly without letting your shoulders roll forward.',
          ], { clip: 'horizontal-cable-fly' }),
          ezBarCurl({ sets: 9, label: '3 x 10 each', grips: ['Wide', 'Normal', 'Reverse'], gripClips: ['ez-bar-curl-wide', 'curl', 'ez-bar-curl-reverse'] }),
          ex('preacher-curl', 'Preacher curl', 'biceps', 'Biceps', [
            'Rest the backs of your upper arms flat on the pad.',
            'Curl the weight up without lifting your elbows.',
            'Lower slowly and stop just before your elbows lock.',
          ], { clip: 'preacher-curl' }),
          ex('triceps-extension', 'Tricep extensions', 'triceps', 'Triceps', [
            'Start with your elbows bent and your upper arms still.',
            'Straighten your arms fully and squeeze.',
            'Bend back slowly. Only your forearms should move.',
          ], { clip: 'triceps-extension' }),
          ex('push-ups', 'Push-ups', 'chest', 'Chest, shoulders, triceps', [
            'Set your hands just wider than your shoulders, body in one line.',
            'Lower until your chest is close to the floor.',
            'Push up without letting your hips sag.',
          ], { clip: 'push-up' }),
        ],
      },
      everyGymDay,
      abFinisher,
    ],
  },
  {
    name: 'Shoulders and back',
    maps: ['d2'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          shoulderPress(),
          ex('cable-row', 'Single arm cable row', 'row', 'Lats, middle back', [
            'Sit or stand tall and let your arm reach forward.',
            'Pull your elbow back past your ribs without twisting.',
            'Reach forward slowly. Do all reps, then switch arms.',
          ]),
          ex('arnold-press', 'Arnold press', 'delts', 'Shoulders, triceps', [
            'Start with the dumbbells at your chin, palms facing you.',
            'Turn your palms forward as you press up.',
            'Reverse the turn on the way down.',
          ]),
          lateralRaise(),
          ex('reverse-fly', 'Reverse fly', 'rear', 'Rear shoulders, upper back', [
            'Hinge forward at the hips with a flat back.',
            'Open your arms wide until they reach shoulder height.',
            'Lower slowly and keep your neck relaxed.',
          ]),
          ex('lat-pulldown', 'Single arm lat pulldown', 'lats', 'Lats', [
            'Reach up and let your shoulder stretch.',
            'Pull your elbow down toward your hip.',
            'Let it rise slowly. Do all reps, then switch arms.',
          ]),
          ex('shrugs', 'Shrugs', 'traps', 'Upper traps', [
            'Stand tall with the weight hanging at arm’s length.',
            'Lift your shoulders straight up toward your ears.',
            'Pause, then lower slowly. Don’t roll your shoulders.',
          ]),
          ex('barbell-row', 'Barbell row', 'row', 'Lats, middle back', [
            'Hinge forward with a flat back and soft knees.',
            'Pull the bar to your lower ribs.',
            'Lower under control and keep your back flat.',
          ]),
        ],
      },
      everyGymDay,
      abFinisher,
    ],
  },
  {
    name: 'Legs and lower back',
    maps: ['quads', 'low'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          ex('squat', 'Squat', 'quads', 'Quads, glutes', [
            'Stand with your feet about shoulder width and brace your core.',
            'Sit down between your hips with your knees tracking over your toes.',
            'Drive up through your whole foot. Set the safety bars first.',
          ]),
          romanianDeadlift(),
          ex('leg-curl', 'Leg curl', 'hams', 'Hamstrings', [
            'Line your knees up with the machine’s pivot.',
            'Curl your heels toward you without lifting your hips.',
            'Return slowly until your legs are nearly straight.',
          ]),
          ex('back-extension', 'Back extension', 'low', 'Lower back, glutes', [
            'Set the pad just below your hips.',
            'Lower your chest with a flat back.',
            'Rise until your body is one straight line, and no higher.',
          ]),
        ],
      },
      everyGymDay,
      abFinisher,
    ],
  },
  {
    name: 'Weighted abs',
    maps: ['d4'],
    sections: [
      {
        title: 'Workout',
        exercises: [
          ex('leg-raise', 'Hanging leg raise', 'abs', 'Abs, hip flexors', [
            'Hang from the bar with your shoulders engaged.',
            'Raise your legs without swinging.',
            'Lower them slowly to a full hang.',
          ], { clip: 'legraise' }),
          ex('decline-sit-up', 'Weighted decline sit-up', 'abs', 'Abs', [
            'Lock your feet in and hold the weight on your chest.',
            'Curl up one section of your back at a time.',
            'Lower slowly without dropping onto the bench.',
          ], { clip: 'weighted-decline-sit-up' }),
          woodchopper(),
          abWheel(),
        ],
      },
      everyGymDay,
    ],
  },
];

export const scholarWarrior: Physique = {
  id: 'scholar-warrior',
  name: 'Scholar Warrior',
  look: 'Fuller and balanced, nothing oversized',
  focus: 'Even all over',
  reach: 'Years of work',
  // Set by Christian on 2026-12-27: 5'9" to 6'0", 170 to 185 lb, 2,600 calories.
  goal: { heights: [69, 72], pounds: [170, 185] },
  calories: 2600,
  week: ['gym', 'gym', 'rest', 'gym', 'gym', 'rest', 'rest'],
  dailySteps: false,
  cardio: '10,000 steps every gym day',
  splits,
  body: { s: 1.17, w: 0.96, a: 1.38, l: 1.1, zones: ['sh', 'chest', 'arms', 'abs', 'back', 'legs'] },
};
