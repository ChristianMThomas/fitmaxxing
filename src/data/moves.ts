import { ex } from './types.ts';
import type { Exercise, Section } from './types.ts';

// Exercises that more than one physique uses, so their steps are only written once.
// The "muscles" and "steps" text is a draft to be checked by a trainer.

type Options = Partial<Exercise>;

export const pikePushUps = (o: Options = {}) => ex('pike-push-ups', 'Pike push-ups', 'delts', 'Shoulders, triceps', [
  'Start in a push-up position and walk your feet in until your hips are high.',
  'Bend your elbows and lower the top of your head toward the floor.',
  'Push back up. Stop the set when your form breaks.',
], o);
export const pullUps = (o: Options = {}) => ex('pull-ups', 'Pull-ups', 'lats', 'Lats, upper back, biceps', [
  'Hang with your hands a little wider than your shoulders.',
  'Pull your elbows down until your chin clears the bar.',
  'Lower all the way down under control.',
], { clip: 'pullup', ...o });
export const diamondPushUps = (o: Options = {}) => ex('diamond-push-ups', 'Diamond push-ups', 'triceps', 'Triceps, chest', [
  'Put your hands together under your chest, thumbs and fingers touching.',
  'Lower your chest to your hands with your elbows close.',
  'Push up without letting your hips sag.',
], o);
export const boxJumps = (o: Options = {}) => ex('box-jumps', 'Box jumps', 'quads', 'Quads, glutes, calves', [
  'Stand a short step from a sturdy box and swing your arms back.',
  'Jump up and land softly with your whole foot on the box.',
  'Stand tall, then step down. Never go to failure, because tired legs miss the box.',
], o);
export const barbellSquats = (o: Options = {}) => ex('squat', 'Barbell squats', 'quads', 'Quads, glutes', [
  'Stand with your feet about shoulder width and brace your core.',
  'Sit down between your hips with your knees tracking over your toes.',
  'Drive up through your whole foot. Set the safety bars first.',
], o);
export const dips = (o: Options = {}) => ex('dips', 'Dips', 'triceps', 'Triceps, chest, shoulders', [
  'Hold yourself up on the bars with straight arms.',
  'Lower until your upper arms are about level with the floor.',
  'Push back up without swinging your legs.',
], { clip: 'dips', ...o });
export const archerPushUps = (o: Options = {}) => ex('archer-push-ups', 'Archer push-ups', 'chest', 'Chest, shoulders, triceps', [
  'Set your hands very wide.',
  'Lower toward one hand while the other arm stays straight.',
  'Push back to the middle and switch sides each rep.',
], o);
export const ezBarCurl = (o: Options = {}) => ex('ez-curl', 'EZ bar curl', 'biceps', 'Biceps and forearms', [
  'Stand tall with your elbows close to your sides.',
  'Curl the bar up without swinging your back.',
  'Lower it slowly until your arms are straight.',
], { clip: 'curl', ...o });
export const shoulderPress = (o: Options = {}) => ex('shoulder-press', 'Shoulder press', 'delts', 'Shoulders, triceps', [
  'Start with the weight at shoulder height and your core tight.',
  'Press straight up until your arms are long.',
  'Lower back to your shoulders without arching your back.',
], o);
export const lateralRaise = (o: Options = {}) => ex('lateral-raise', 'Lateral raise', 'delts', 'Side shoulders', [
  'Hold the weights by your sides with a slight bend in your elbows.',
  'Lift out to the sides until your arms reach shoulder height.',
  'Lower slowly. Go lighter if you need to swing.',
], o);
export const romanianDeadlift = (o: Options = {}) => ex('romanian-deadlift', 'Romanian deadlift', 'hams', 'Hamstrings, glutes, lower back', [
  'Hold the bar at your hips with soft knees.',
  'Push your hips back and slide the bar down your thighs, back flat.',
  'Stop when your hamstrings are tight, then stand tall.',
], o);
export const woodchopper = (o: Options = {}) => ex('woodchopper', 'Cable woodchopper', 'obl', 'Obliques', [
  'Stand side-on to the cable with both hands on the handle.',
  'Pull across your body, turning your chest and hips together.',
  'Return slowly. Do all reps, then switch sides.',
], { label: '3 x 10 / side', reps: '10 / side', clip: 'cable-woodchopper', ...o });
export const abWheel = (o: Options = {}) => ex('ab-wheel', 'Ab wheel rollout', 'abs', 'Abs', [
  'Kneel with the wheel under your shoulders and brace hard.',
  'Roll forward only as far as your back stays flat.',
  'Pull back to the start with your abs.',
], { clip: 'ab-wheel-rollout', ...o });

/** Follows every workout of the leanest physiques. */
export const absAfterWorkout: Section = {
  title: 'Abs, after every workout',
  exercises: [
    ex('leg-raise', 'Hanging leg raises', 'abs', 'Abs, hip flexors', [
      'Hang from the bar with your shoulders engaged.',
      'Raise your legs without swinging.',
      'Lower them slowly to a full hang.',
    ], { clip: 'legraise' }),
    ex('dragon-flags', 'Dragon flags', 'abs', 'Abs, hip flexors', [
      'Lie on a bench and hold it firmly behind your head.',
      'Lift your body in one straight line, resting on your upper back.',
      'Lower slowly. Bend your knees if your lower back arches.',
    ], { clip: 'dragon-fly' }),
    ex('weighted-plank', 'Weighted planks', 'abs', 'Abs, lower back', [
      'Set your forearms down with your body in one straight line.',
      'Have someone place the plate on your upper back.',
      'Squeeze your abs and keep your hips level for the whole minute.',
    ], { hold: 60, reps: '1 min', label: '3 x 1 minute' }),
  ],
};
export const everyDay: Section = { title: 'Every day', steps: true, exercises: [] };
