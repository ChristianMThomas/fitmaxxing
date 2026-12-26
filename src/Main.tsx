import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { exercisesOf, physiqueOf } from './data/physiques/index.ts';
import { finishedWorkout, penaltyOpen } from './game/engine';
import { useGame } from './game/store';
import { PenaltyNotice, RankUp } from './screens/Alerts';
import { Home } from './screens/Home';
import { Opening } from './screens/Opening';
import { Penalty } from './screens/Penalty';
import { PhysiqueScreen, StatsScreen } from './screens/Setup';
import { Status } from './screens/Status';
import { ExerciseScreen, WorkoutList } from './screens/Workout';
import { buzz, T } from './ui/kit';
import { C } from './ui/theme';

const TABS = [
  ['Home', 'M4 11 12 4l8 7v9H4z'],
  ['Workout', 'M3 12h18M6 7v10M18 7v10'],
  ['Status', 'M5 20v-7M12 20V5M19 20v-10'],
  ['Physique', 'M12 4a2.5 2.5 0 1 0 .01 0M6 20l1-9h10l1 9'],
] as const;
type Tab = (typeof TABS)[number][0];

export function Main() {
  const { state } = useGame();
  if (state.phase === 'opening') return <Opening />;
  if (state.phase === 'stats') return <StatsScreen />;
  if (state.phase === 'physique') return <PhysiqueScreen setup />;
  return <Game />;
}

function Game() {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('Home');
  const [split, setSplit] = useState(state.split);
  const [exercise, setExercise] = useState<number | null>(null);
  const [penalty, setPenalty] = useState(penaltyOpen(state));
  const [rankUp, setRankUp] = useState(false);
  /** When the current rest ends, or 0. It lives here so it survives moving between exercises. */
  const [restEnd, setRestEnd] = useState(0);

  // A new day opens on the next workout, and in the Penalty Zone if one is due.
  const day = useRef(state.today);
  useEffect(() => {
    if (day.current === state.today) return;
    day.current = state.today;
    setSplit(state.split);
    setExercise(null);
    setRestEnd(0);
    setPenalty(penaltyOpen(state));
  }, [state]);
  const plan = useRef(state.physique);
  useEffect(() => {
    if (plan.current === state.physique) return;
    plan.current = state.physique;
    setSplit(state.split);
    setRestEnd(0);
  }, [state.physique, state.split]);
  const ranked = useRef(state.day.rankedUp);
  useEffect(() => {
    if (state.day.rankedUp && !ranked.current) setRankUp(true);
    ranked.current = state.day.rankedUp;
  }, [state.day.rankedUp]);

  if (state.notice) return <PenaltyNotice notice={state.notice} close={() => update((s) => ({ ...s, notice: null }))} />;
  if (rankUp) return <RankUp rank={state.rank} close={() => setRankUp(false)} />;
  if (penalty && penaltyOpen(state)) return <Penalty close={() => setPenalty(false)} />;
  // For one frame after a switch, the old day number may not exist in the new plan.
  const shownSplit = Math.min(split, physiqueOf(state.physique).splits.length - 1);
  if (exercise !== null && exercise < exercisesOf(state.physique, shownSplit).length) {
    return (
      <ExerciseScreen key={`${shownSplit}:${exercise}`} split={shownSplit} index={exercise} go={setExercise} restEnd={restEnd} setRestEnd={setRestEnd}
        back={() => { setExercise(null); const f = finishedWorkout(state.day); if (f?.physique === state.physique && f.split === shownSplit) setTab('Home'); }} />
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <View style={{ flex: 1 }}>
        {tab === 'Home' && <Home openWorkout={(i) => { setSplit(i); setTab('Workout'); }} openPhysique={() => setTab('Physique')} openPenalty={() => setPenalty(true)} />}
        {tab === 'Workout' && <WorkoutList split={shownSplit} onSplit={setSplit} open={setExercise} />}
        {tab === 'Status' && <Status onNextDay={() => setTab('Home')} />}
        {tab === 'Physique' && <PhysiqueScreen />}
      </View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 10), backgroundColor: '#050B16', borderTopWidth: 1, borderTopColor: '#1B3A63' }}>
        {TABS.map(([name, d]) => {
          const on = name === tab, color = on ? C.link : C.mute;
          return (
            <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={name} onPress={() => { buzz.light(); setTab(name); }}
              style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={d} fill="none" stroke={color} strokeWidth="1.8" /></Svg>
              <T tone={on ? 'strong' : 'body'} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 17, color }}>{name}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
