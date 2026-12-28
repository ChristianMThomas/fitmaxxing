import { ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { physiqueOf } from '../data/physiques/index.ts';
import {
  addDays, finishedWorkout, level, liveStreak, Mission, missions, nextGoal, penaltyOpen, RANKS, resume, State, toggleHabit, totalXp, weekday,
} from '../game/engine';
import { useGame } from '../game/store';
import { Bar, Button, buzz, Check, Chevron, Enter, Glow, glows, SystemWindow, T, Tag } from '../ui/kit';
import { ConnectHealth, useSteps } from '../ui/AppleHealth';
import { C, F } from '../ui/theme';
import { WEEKDAYS, WeekCalendar } from '../ui/WeekCalendar';

function useTimeLeft() {
  const calc = () => {
    const now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const min = Math.floor((+end - +now) / 60000);
    return `${Math.floor(min / 60)}h ${min % 60}m left`;
  };
  const [text, setText] = useState(calc);
  useEffect(() => { const t = setInterval(() => setText(calc()), 15000); return () => clearInterval(t); }, []);
  return text;
}

/** Counts down to the start of a game day. The test tool can run the game ahead of the real date. */
function Countdown({ date, dayOffset }: { date: string; dayOffset: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const [y, m, d] = addDays(date, -dayOffset).split('-').map(Number);
  const left = Math.max(0, Math.ceil((+new Date(y, m - 1, d) - now) / 1000));
  const days = Math.floor(left / 86400), hours = Math.floor(left / 3600) % 24, min = Math.floor(left / 60) % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <T tone="title" accessibilityRole="timer" accessibilityLabel={`${days} days, ${hours} hours, ${min} minutes`} maxFontSizeMultiplier={1.1}
      style={{ fontSize: 36, lineHeight: 48, fontVariant: ['tabular-nums'] }}>
      {days > 0 ? `${days}d ` : ''}{two(hours)}:{two(min)}:{two(left % 60)}
    </T>
  );
}

const goalDay = (s: State, date: string) => (date === addDays(s.today, 1) ? 'tomorrow' : `on ${WEEKDAYS[weekday(date)]}`);

/** A rest day keeps the missions closed and counts down to the next goal. */
function RestWindow({ state, open, children }: { state: State; open: number; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const goal = nextGoal(state);
  return (
    <SystemWindow>
      <Tag>Rest day</Tag>
      <View>
        <T tone="soft">Next goal in</T>
        <Countdown date={goal.date} dayOffset={state.dayOffset} />
        <T tone="strong">{goal.title} {goalDay(state, goal.date)}</T>
      </View>
      <View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => { buzz.light(); setShown(!shown); }}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ flex: 1 }}><T tone="strong">Optional extras</T><T tone="mute">{open === 0 ? 'All done, today counts' : 'Earn XP, or just recover'}</T></View>
          <View style={{ transform: [{ rotate: shown ? '-90deg' : '90deg' }] }}><Chevron /></View>
        </Pressable>
        {shown && <View style={{ marginTop: 12 }}>{children}<T tone="small" style={{ paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line }}>Finish them all and today adds to your streak. Skipping them costs nothing.</T></View>}
      </View>
    </SystemWindow>
  );
}

/** Rank, name, level and XP. The desktop dashboard also shows the streak here. */
export function PlayerBar({ streak }: { streak?: boolean }) {
  const { state } = useGame();
  const lv = level(totalXp(state));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 4 }}>
      <View accessible accessibilityLabel={`${RANKS[state.rank]} rank`} style={{ width: 56, height: 56, borderWidth: 1, borderColor: state.rank === 5 ? C.gold : C.spark, alignItems: 'center', justifyContent: 'center' }}>
        <T allowFontScaling={false} style={[{ fontFamily: F.wideBold, fontSize: 30, lineHeight: 40 }, state.rank === 5 ? [{ color: C.gold }, glows.gold] : glows.blue]}>{RANKS[state.rank]}</T>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <T tone="strong" numberOfLines={1} style={{ fontSize: 18, lineHeight: 25, flexShrink: 1 }}>{state.name || 'Player'}</T>
          <T tone="small">Level {lv.level}, {lv.into} of {lv.need} XP</T>
        </View>
        <Bar value={lv.into / lv.need} />
      </View>
      {streak && <T tone="strong">{liveStreak(state)} day streak</T>}
    </View>
  );
}

export function PenaltyBanner({ open }: { open: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={open} style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: C.red, backgroundColor: '#14070D' }}>
      <View style={{ flex: 1 }}><T tone="strong" color={C.redSoft}>Penalty Zone is open</T><T tone="small">Finish it today to protect your streak.</T></View>
      <Chevron />
    </Pressable>
  );
}

/** Today's missions, or the rest day or paused window in their place. */
export function MissionsWindow({ openWorkout }: { openWorkout: (split: number) => void }) {
  const { state, update } = useGame();
  const left = useTimeLeft();
  const steps = useSteps();
  const list = missions(state).map((m) => (m.id === 'steps' && steps ? { ...m, sub: steps.text } : m));
  const open = list.filter((m) => !m.done).length;
  const streak = liveStreak(state);
  const finished = finishedWorkout(state.day);
  const goal = nextGoal(state);
  const press = (m: Mission) => {
    if (m.id === 'workout') { openWorkout(finished?.physique === state.physique ? finished.split : state.split); return; }
    if (m.id === 'steps' && m.done && steps?.reached) { buzz.light(); return; }
    if (m.done) buzz.light(); else buzz.success();
    const id = m.id;
    update((s) => toggleHabit(s, id));
  };
  const rows = (
    <View>
      {list.map((m) => (
        <Pressable key={m.id} onPress={() => press(m)}
          accessibilityRole={m.id === 'workout' ? 'button' : 'checkbox'} accessibilityState={m.id === 'workout' ? undefined : { checked: m.done }}
          accessibilityLabel={`${m.title}. ${m.sub}. ${m.xp} XP${m.done ? '. Done' : ''}`}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 74, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
          <Check on={m.done} />
          <View style={{ flex: 1 }}><T>{m.title}</T><T tone="mute">{m.sub}</T></View>
          <T tone="strong" color={C.link} style={{ fontSize: 15 }}>+{m.xp} XP</T>
          {m.id === 'workout' && <Chevron />}
        </Pressable>
      ))}
      {list.some((m) => m.id === 'steps' && !m.done) && <ConnectHealth />}
    </View>
  );
  return state.paused ? (
    <SystemWindow>
      <Tag>Paused</Tag>
      <T tone="title" accessibilityRole="header">Recover first.</T>
      <T tone="soft">Missions, penalties and rank drops are stopped.{state.streak > 0 ? ` Your ${state.streak} day streak is safe.` : ''}</T>
      <Button label="I'm ready to train" onPress={() => update(resume)} />
    </SystemWindow>
  ) : state.day.kind === 'rest' ? (
    <RestWindow key={state.today} state={state} open={open}>{rows}</RestWindow>
  ) : (
    <SystemWindow>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tag>{state.day.kind === 'jog' ? 'Jog day' : 'Today'}</Tag><T tone="small">{left}</T>
      </View>
      <T tone="title" accessibilityRole="header">{open === 0 ? 'Day cleared.' : `${open} mission${open === 1 ? '' : 's'} left`}</T>
      {rows}
      <View style={{ paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line }}>
        {open === 0
          ? <T tone="small">{state.day.off ? 'Your streak starts counting again tomorrow.' : `${streak} day streak. ${goal.title} ${goalDay(state, goal.date)}.`}</T>
          : state.cycle === 0
            ? <T tone="small">Your first day is free. From tomorrow, a missed mission opens the <T tone="strong" color="#FF6B81" style={{ fontSize: 14 }}>Penalty Zone</T>.</T>
            : <T tone="small">Miss one and tomorrow opens in the <T tone="strong" color="#FF6B81" style={{ fontSize: 14 }}>Penalty Zone</T>.</T>}
      </View>
    </SystemWindow>
  );
}

export function Home({ openWorkout, openPhysique, openPenalty }: {
  openWorkout: (split: number) => void; openPhysique: () => void; openPenalty: () => void;
}) {
  const { state } = useGame();
  const insets = useSafeAreaInsets();
  const plan = physiqueOf(state.physique);
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.4} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 24, gap: 18 }}>
        <PlayerBar />

        {penaltyOpen(state) && <PenaltyBanner open={openPenalty} />}

        <WeekCalendar key={`${state.physique}:${state.workoutDays}`} />

        <Enter style={{ marginHorizontal: 16 }}>
          <MissionsWindow openWorkout={openWorkout} />
        </Enter>

        <Pressable accessibilityRole="button" onPress={openPhysique} style={({ pressed }) => ({ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: C.edge, backgroundColor: C.steel, opacity: pressed ? 0.7 : 1 })}>
          <View><T tone="mute">Training toward</T><T tone="strong" style={{ fontSize: 17, lineHeight: 24 }}>{plan.name}, {plan.splits.length} days a week</T></View>
          <Chevron />
        </Pressable>
      </ScrollView>
    </View>
  );
}
