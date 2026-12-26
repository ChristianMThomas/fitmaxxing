import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { finishedSplit, penaltyOpen } from './game/engine';
import { useGame } from './game/store';
import { ChooseSave, LoggedOut } from './screens/Account';
import { PenaltyNotice, RankUp } from './screens/Alerts';
import { Home } from './screens/Home';
import { Opening } from './screens/Opening';
import { Penalty } from './screens/Penalty';
import { Profile } from './screens/Profile';
import { PhysiqueScreen, StatsScreen } from './screens/Setup';
import { ExerciseScreen, WorkoutList } from './screens/Workout';
import { buzz, T } from './ui/kit';
import { C } from './ui/theme';

const TABS = [
  ['Home', 'M4 11 12 4l8 7v9H4z'],
  ['Workout', 'M3 12h18M6 7v10M18 7v10'],
  ['Physique', 'M4 6l5-2c1 2.5 5 2.5 6 0l5 2-3 7v7H7v-7z'],
  ['Profile', 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 3.5-7 8-7s8 2 8 7'],
] as const;
type Tab = (typeof TABS)[number][0];

export function Main() {
  const { state, question, loggedOut } = useGame();
  if (question) return <ChooseSave />;
  if (loggedOut && state.phase === 'opening') return <LoggedOut />;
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

  // A new day opens on the next workout, and in the Penalty Zone if one is due. So does progress from another phone.
  const at = `${state.today}:${state.split}`, day = useRef(at);
  useEffect(() => {
    if (day.current === at) return;
    day.current = at;
    setSplit(state.split);
    setExercise(null);
    setPenalty(penaltyOpen(state));
  }, [state]);
  const ranked = useRef(state.day.rankedUp);
  useEffect(() => {
    if (state.day.rankedUp && !ranked.current) setRankUp(true);
    ranked.current = state.day.rankedUp;
  }, [state.day.rankedUp]);

  if (state.notice) return <PenaltyNotice notice={state.notice} close={() => update((s) => ({ ...s, notice: null }))} />;
  if (rankUp) return <RankUp rank={state.rank} close={() => setRankUp(false)} />;
  if (penalty && penaltyOpen(state)) return <Penalty close={() => setPenalty(false)} />;
  if (exercise !== null) {
    return (
      <ExerciseScreen key={`${split}:${exercise}`} split={split} index={exercise} go={setExercise}
        back={() => { setExercise(null); if (finishedSplit(state.day) === split) setTab('Home'); }} />
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <View style={{ flex: 1 }}>
        {tab === 'Home' && <Home openWorkout={(i) => { setSplit(i); setTab('Workout'); }} openPhysique={() => setTab('Physique')} openPenalty={() => setPenalty(true)} />}
        {tab === 'Workout' && <WorkoutList split={split} onSplit={setSplit} open={setExercise} />}
        {tab === 'Physique' && <PhysiqueScreen />}
        {tab === 'Profile' && <Profile onNextDay={() => setTab('Home')} />}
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
