// Christian's own 4 day split. This is the source of truth for the Scholar Warrior plan.
// Exercises, sets and reps are his. The "muscles" and "steps" text is a draft to be checked by a trainer.

export type MapKey =
  | 'abs' | 'biceps' | 'chest' | 'delts' | 'hams' | 'lats' | 'low' | 'lower' | 'mid'
  | 'obl' | 'quads' | 'rear' | 'row' | 'traps' | 'triceps' | 'upper' | 'd1' | 'd2' | 'd4';
export type ClipKey = 'curl' | 'legraise' | 'pullup';

export type Exercise = {
  id: string;
  name: string;
  /** Total sets. With grips, this is split evenly between them. */
  sets: number;
  reps: string;
  /** Shown in the list, for example "3 x 10". */
  label: string;
  grips?: string[];
  map: MapKey;
  /** Leave out until a clip with correct form exists. The app then shows "Video coming". */
  clip?: ClipKey;
  muscles: string;
  steps: [string, string, string];
};
export type Section = { title: string; exercises: Exercise[] };
export type Split = { name: string; maps: MapKey[]; sections: Section[] };

const ex = (
  id: string, name: string, map: MapKey, muscles: string, steps: [string, string, string],
  o: Partial<Exercise> = {},
): Exercise => ({ id, name, map, muscles, steps, sets: 3, reps: '10', label: '3 x 10', ...o });

const everyGymDay: Section = {
  title: 'Every gym day',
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
    ]),
    ex('side-crunches', 'Side crunches', 'obl', 'Obliques', [
      'Lie on your back with both knees dropped to one side.',
      'Crunch straight up, bringing your ribs toward your hip.',
      'Lower slowly, and switch sides partway through each set.',
    ], { reps: '33', label: '3 x 33' }),
    ex('cable-crunches', 'Cable crunches', 'abs', 'Abs', [
      'Kneel facing the cable and hold the rope beside your head.',
      'Curl your ribs down toward your hips. Keep your hips still.',
      'Come back up slowly until your abs stretch.',
    ], { reps: '12-15', label: '3 x 12-15' }),
  ],
};

export const SPLITS: Split[] = [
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
          ]),
          ex('decline-fly', 'Decline cable fly', 'lower', 'Lower chest', [
            'Set the pulleys high and step forward with a slight bend in your elbows.',
            'Sweep your hands down and together in front of your hips.',
            'Open back up slowly until you feel your chest stretch.',
          ]),
          ex('horizontal-fly', 'Horizontal cable fly', 'mid', 'Middle chest', [
            'Set the pulleys at chest height and step forward, elbows slightly bent.',
            'Bring your hands together straight in front of your chest.',
            'Open back up slowly without letting your shoulders roll forward.',
          ]),
          ex('ez-curl', 'EZ bar curl', 'biceps', 'Biceps and forearms', [
            'Stand tall with your elbows close to your sides.',
            'Curl the bar up without swinging your back.',
            'Lower it slowly until your arms are straight.',
          ], { sets: 9, label: '3 x 10 each', grips: ['Wide', 'Normal', 'Reverse'], clip: 'curl' }),
          ex('preacher-curl', 'Preacher curl', 'biceps', 'Biceps', [
            'Rest the backs of your upper arms flat on the pad.',
            'Curl the weight up without lifting your elbows.',
            'Lower slowly and stop just before your elbows lock.',
          ]),
          ex('triceps-extension', 'Tricep extensions', 'triceps', 'Triceps', [
            'Start with your elbows bent and your upper arms still.',
            'Straighten your arms fully and squeeze.',
            'Bend back slowly. Only your forearms should move.',
          ]),
          ex('push-ups', 'Push-ups', 'chest', 'Chest, shoulders, triceps', [
            'Set your hands just wider than your shoulders, body in one line.',
            'Lower until your chest is close to the floor.',
            'Push up without letting your hips sag.',
          ]),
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
          ex('shoulder-press', 'Shoulder press', 'delts', 'Shoulders, triceps', [
            'Start with the weight at shoulder height and your core tight.',
            'Press straight up until your arms are long.',
            'Lower back to your shoulders without arching your back.',
          ]),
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
          ex('lateral-raise', 'Lateral raise', 'delts', 'Side shoulders', [
            'Hold the weights by your sides with a slight bend in your elbows.',
            'Lift out to the sides until your arms reach shoulder height.',
            'Lower slowly. Go lighter if you need to swing.',
          ]),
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
          ex('romanian-deadlift', 'Romanian deadlift', 'hams', 'Hamstrings, glutes, lower back', [
            'Hold the bar at your hips with soft knees.',
            'Push your hips back and slide the bar down your thighs, back flat.',
            'Stop when your hamstrings are tight, then stand tall.',
          ]),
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
          ]),
          ex('woodchopper', 'Cable woodchopper', 'obl', 'Obliques', [
            'Stand side-on to the cable with both hands on the handle.',
            'Pull across your body, turning your chest and hips together.',
            'Return slowly. Do all reps, then switch sides.',
          ], { label: '3 x 10 / side', reps: '10 per side' }),
          ex('ab-wheel', 'Ab wheel rollout', 'abs', 'Abs', [
            'Kneel with the wheel under your shoulders and brace hard.',
            'Roll forward only as far as your back stays flat.',
            'Pull back to the start with your abs.',
          ]),
        ],
      },
      everyGymDay,
    ],
  },
];

export const exercisesOf = (split: number): Exercise[] =>
  SPLITS[split].sections.flatMap((s) => s.exercises);
export const setsOf = (split: number): number =>
  exercisesOf(split).reduce((n, e) => n + e.sets, 0);

/** Goal weight range in pounds at 5'10". A rough estimate from the look, not advice. */
export const GOAL_AT_70_INCHES: [number, number] = [170, 185];
