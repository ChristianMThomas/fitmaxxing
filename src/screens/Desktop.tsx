import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { exercisesOf, physiqueOf, setsOf } from '../data/physiques/index.ts';
import { finishedWorkout, penaltyOpen, setsDone, splitSetsDone } from '../game/engine';
import { useGame } from '../game/store';
import type { Tab } from '../Main';
import { BodyOutline } from '../ui/BodyOutline';
import { useFullWindow } from '../ui/Frame';
import { buzz, Check, Chevron, Enter, Glow, SystemWindow, T, Tag } from '../ui/kit';
import { CHARACTERS, MAPS } from '../ui/media';
import { C } from '../ui/theme';
import { WeekCalendar } from '../ui/WeekCalendar';
import { MissionsWindow, PenaltyBanner, PlayerBar } from './Home';
import { Profile, StatsWindow } from './Profile';
import { goalRange, PhysiqueScreen, Row } from './Setup';
import { ExerciseScreen, WorkoutList } from './Workout';

/** The next workout, or the one finished today. A row opens that exercise. */
function WorkoutProgress({ openExercise }: { openExercise: (split: number, index: number) => void }) {
  const { state } = useGame();
  const id = state.physique, finished = finishedWorkout(state.day);
  const split = finished?.physique === id ? finished.split : state.split;
  return (
    <SystemWindow pad={16}>
      <Tag>{finished?.physique === id ? 'Workout done' : 'Next workout'}</Tag>
      <View>
        <T tone="title" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 27 }}>{physiqueOf(id).splits[split].name}</T>
        <T tone="soft">{splitSetsDone(state.day, id, split)} of {setsOf(id, split)} sets done</T>
      </View>
      <View>
        {exercisesOf(id, split).map((e, i) => {
          const done = setsDone(state.day, id, split, e.id);
          return (
            <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.label}, ${done} of ${e.sets} sets done`} onPress={() => { buzz.light(); openExercise(split, i); }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
              <Image source={MAPS[e.map]} style={{ width: 44, height: 44, borderWidth: 1, borderColor: C.line }} />
              <View style={{ flex: 1 }}><T tone="strong" style={{ fontSize: 15 }}>{e.name}</T><T tone="small">{e.label}</T></View>
              <T tone="small" color={done > 0 ? C.link : C.mute}>{Math.min(done, e.sets)} of {e.sets}</T>
              <Check on={done >= e.sets} size={24} />
            </Pressable>
          );
        })}
      </View>
    </SystemWindow>
  );
}

function TargetPhysique({ open }: { open: () => void }) {
  const { state } = useGame();
  const plan = physiqueOf(state.physique), picture = CHARACTERS[state.physique];
  const goal = goalRange(plan, state.stats);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Target physique, ${plan.name}. Goal weight ${goal}. Trains most ${plan.focus}`} onPress={() => { buzz.light(); open(); }}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <SystemWindow>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Tag>Target physique</Tag><Chevron /></View>
        {picture
          ? <Image source={picture} accessibilityLabel={`${plan.name} character`} style={{ height: 300, width: 166, alignSelf: 'center' }} />
          : <BodyOutline physique={plan} height={300} />}
        <View>
          <T tone="title" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 27, marginBottom: 8 }}>{plan.name}</T>
          <Row a="Goal weight" b={goal} />
          <Row a="Trains most" b={plan.focus} />
        </View>
      </SystemWindow>
    </Pressable>
  );
}

function Dashboard({ openWorkout, openExercise, openPhysique, openPenalty }: {
  openWorkout: (split: number) => void; openExercise: (split: number, index: number) => void; openPhysique: () => void; openPenalty: () => void;
}) {
  const { state } = useGame();
  const { width } = useWindowDimensions();
  const three = width >= 1500;
  const workout = <WorkoutProgress openExercise={openExercise} />;
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.4} />
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 1400, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 24, gap: 18 }}>
        <View style={{ paddingHorizontal: 12 }}><PlayerBar streak /></View>
        {penaltyOpen(state) && <PenaltyBanner open={openPenalty} />}
        <WeekCalendar key={`${state.physique}:${state.workoutDays}`} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, marginHorizontal: 16 }}>
          <Enter style={{ flex: 1, gap: 16 }}><MissionsWindow openWorkout={openWorkout} />{!three && workout}</Enter>
          {three && <View style={{ flex: 1 }}>{workout}</View>}
          <View style={{ flex: 1, gap: 16 }}><StatsWindow /><TargetPhysique open={openPhysique} /></View>
        </View>
      </ScrollView>
    </View>
  );
}

const Column = ({ children }: { children: ReactNode }) => (
  <View style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.line }}>{children}</View>
);

/** The wide browser layout: a side menu beside the current tab. All game state lives in Main. */
export function Desktop({ tabs, tab, setTab, split, setSplit, exercise, setExercise, back, restEnd, setRestEnd, openPenalty }: {
  tabs: readonly (readonly [Tab, string])[]; tab: Tab; setTab: (t: Tab) => void; split: number; setSplit: (i: number) => void;
  exercise: number | null; setExercise: (i: number | null) => void; back: () => void; restEnd: number; setRestEnd: (t: number) => void; openPenalty: () => void;
}) {
  useFullWindow();
  const openSplit = (i: number) => { setSplit(i); setExercise(null); };
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.void }}>
      <View style={{ width: 220, paddingHorizontal: 12, paddingTop: 24, gap: 24, backgroundColor: '#050B16', borderRightWidth: 1, borderRightColor: '#1B3A63' }}>
        <T tone="title" style={{ fontSize: 18, lineHeight: 26, paddingHorizontal: 12 }}>Fitmaxxing</T>
        <View accessibilityRole="tablist" style={{ gap: 4 }}>
          {tabs.map(([name, d]) => {
            const on = name === tab, color = on ? C.link : C.mute, label = name === 'Home' ? 'Dashboard' : name;
            return (
              <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={label} onPress={() => { buzz.light(); setTab(name); }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderLeftWidth: 3, borderLeftColor: on ? C.spark : 'transparent', backgroundColor: on ? C.steel : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={d} fill="none" stroke={color} strokeWidth="1.8" /></Svg>
                <T tone={on ? 'strong' : 'body'} style={{ color }}>{label}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'Home' && (
          <Dashboard openWorkout={(i) => { openSplit(i); setTab('Workout'); }} openExercise={(i, n) => { setSplit(i); setExercise(n); setTab('Workout'); }}
            openPhysique={() => setTab('Physique')} openPenalty={openPenalty} />
        )}
        {tab === 'Workout' && (
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={{ width: 440, borderRightWidth: 1, borderRightColor: C.line }}><WorkoutList split={split} onSplit={openSplit} open={setExercise} /></View>
            <View style={{ flex: 1 }}>
              <View style={{ flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
                {exercise !== null
                  ? <ExerciseScreen key={`${split}:${exercise}`} split={split} index={exercise} go={setExercise} restEnd={restEnd} setRestEnd={setRestEnd} back={back} />
                  : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><T tone="mute">Pick an exercise to log your sets.</T></View>}
              </View>
            </View>
          </View>
        )}
        {tab === 'Physique' && <Column><PhysiqueScreen /></Column>}
        {tab === 'Profile' && <Column><Profile onNextDay={() => setTab('Home')} /></Column>}
      </View>
    </View>
  );
}
