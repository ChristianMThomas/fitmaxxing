import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { exercisesOf, physiqueOf } from './data/physiques/index.ts';
import { finishedWorkout, penaltyOpen } from './game/engine';
import { useGame } from './game/store';
import { ChooseSave, LoggedOut } from './screens/Account';
import { Desktop } from './screens/Desktop';
import { PenaltyNotice, RankUp } from './screens/Alerts';
import { Home } from './screens/Home';
import { Opening } from './screens/Opening';
import { Penalty } from './screens/Penalty';
import { Profile } from './screens/Profile';
import { PhysiqueScreen, StatsScreen } from './screens/Setup';
import { ExerciseScreen, WorkoutList } from './screens/Workout';
import { Frame, useWide } from './ui/Frame';
import { buzz, T } from './ui/kit';
import { C } from './ui/theme';

const TABS = [
  ['Home', 'M4 11 12 4l8 7v9H4z'],
  ['Workout', 'M3 12h18M6 7v10M18 7v10'],
  ['Physique', 'M4 6l5-2c1 2.5 5 2.5 6 0l5 2-3 7v7H7v-7z'],
  ['Profile', 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 3.5-7 8-7s8 2 8 7'],
] as const;
export type Tab = (typeof TABS)[number][0];

export function Main() {
  return <Frame><Screens /></Frame>;
}

function Screens() {
  const { state, question, loggedOut } = useGame();
  if (question) return <ChooseSave />;
  if (loggedOut && state.phase === 'opening') return <LoggedOut />;
  if (state.phase === 'opening') return <Opening />;
  if (state.phase === 'stats') return <StatsScreen />;
  if (state.phase === 'physique') return <PhysiqueScreen setup />;
  return <Game />;
}

function Game() {
  const { state, update, rankedOvernight, store } = useGame();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('Home');
  const [split, setSplit] = useState(state.split);
  const [exercise, setExercise] = useState<number | null>(null);
  const [penalty, setPenalty] = useState(penaltyOpen(state));
  const [rankUp, setRankUp] = useState(false);
  /** When the current rest ends, or 0. It lives here so it survives moving between exercises. */
  const [restEnd, setRestEnd] = useState(0);
  const wide = useWide();

  // A new day opens on the next workout, and in the Penalty Zone if one is due. So does progress from another phone.
  // Switching physiques only changes the workout, so it doesn't bring back a penalty the player put off.
  const { today, physique, split: next } = state, seen = useRef({ today, physique, next });
  useEffect(() => {
    const last = seen.current;
    if (last.today === today && last.physique === physique && last.next === next) return;
    seen.current = { today, physique, next };
    setSplit(next);
    setExercise(null);
    setRestEnd(0);
    if (last.today !== today || last.physique === physique) setPenalty(penaltyOpen(state));
  }, [state]);
  const ranked = useRef(state.day.rankedUp);
  useEffect(() => {
    if (state.day.rankedUp && !ranked.current) setRankUp(true);
    ranked.current = state.day.rankedUp;
  }, [state.day.rankedUp]);

  if (state.notice) return <PenaltyNotice notice={state.notice} close={() => update((s) => ({ ...s, notice: null }))} />;
  if (rankUp || rankedOvernight) return <RankUp rank={state.rank} close={() => { setRankUp(false); if (rankedOvernight) store.seenRankUp(); }} />;
  if (penalty && penaltyOpen(state)) return <Penalty close={() => setPenalty(false)} />;
  // For one frame after a switch, the old day number may not exist in the new plan.
  const shownSplit = Math.min(split, physiqueOf(state.physique).splits.length - 1);
  const opened = exercise !== null && exercise < exercisesOf(state.physique, shownSplit).length ? exercise : null;
  const back = () => { setExercise(null); const f = finishedWorkout(state.day); if (f?.physique === state.physique && f.split === shownSplit) setTab('Home'); };
  if (wide) {
    // Leaving the Workout tab closes the exercise, so a narrowed window doesn't show it over another tab.
    return (
      <Desktop tabs={TABS} tab={tab} setTab={(t) => { if (t !== 'Workout') setExercise(null); setTab(t); }} split={shownSplit} setSplit={setSplit}
        exercise={opened} setExercise={setExercise} back={back} restEnd={restEnd} setRestEnd={setRestEnd} openPenalty={() => setPenalty(true)} />
    );
  }
  if (opened !== null) {
    return <ExerciseScreen key={`${shownSplit}:${opened}`} split={shownSplit} index={opened} go={setExercise} restEnd={restEnd} setRestEnd={setRestEnd} back={back} />;
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <View style={{ flex: 1 }}>
        {tab === 'Home' && <Home openWorkout={(i) => { setSplit(i); setTab('Workout'); }} openPhysique={() => setTab('Physique')} openPenalty={() => setPenalty(true)} />}
        {tab === 'Workout' && <WorkoutList split={shownSplit} onSplit={setSplit} open={setExercise} />}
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
