import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { physiqueOf } from '../data/physiques/index.ts';
import {
  finishedWorkout, level, liveStreak, Mission, missions, penaltyOpen, RANKS, resume, toggleHabit, totalXp,
} from '../game/engine';
import { useGame } from '../game/store';
import { Bar, Button, buzz, Check, Chevron, Enter, Glow, glows, SystemWindow, T, Tag } from '../ui/kit';
import { C, F } from '../ui/theme';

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

export function Home({ openWorkout, openPhysique, openPenalty }: {
  openWorkout: (split: number) => void; openPhysique: () => void; openPenalty: () => void;
}) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const left = useTimeLeft();
  const list = missions(state);
  const open = list.filter((m) => !m.done).length;
  const lv = level(totalXp(state));
  const streak = liveStreak(state);
  const finished = finishedWorkout(state.day);
  const plan = physiqueOf(state.physique);
  const tag = { gym: 'Today', rest: 'Rest day', jog: 'Jog day' }[state.day.kind];
  const press = (m: Mission) => {
    if (m.id === 'workout') { openWorkout(finished?.physique === state.physique ? finished.split : state.split); return; }
    if (m.done) buzz.light(); else buzz.success();
    const id = m.id;
    update((s) => toggleHabit(s, id));
  };
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.4} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: 24, gap: 18 }}>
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
        </View>

        {penaltyOpen(state) && (
          <Pressable accessibilityRole="button" onPress={openPenalty} style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: C.red, backgroundColor: '#14070D' }}>
            <View style={{ flex: 1 }}><T tone="strong" color={C.redSoft}>Penalty Zone is open</T><T tone="small">Finish it today to protect your streak.</T></View>
            <Chevron />
          </Pressable>
        )}

        <Enter style={{ marginHorizontal: 16 }}>
          {state.paused ? (
            <SystemWindow>
              <Tag>Paused</Tag>
              <T tone="title" accessibilityRole="header">Recover first.</T>
              <T tone="soft">Missions, penalties and rank drops are stopped.{state.streak > 0 ? ` Your ${state.streak} day streak is safe.` : ''}</T>
              <Button label="I'm ready to train" onPress={() => update(resume)} />
            </SystemWindow>
          ) : (
            <SystemWindow>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Tag>{tag}</Tag><T tone="small">{left}</T>
              </View>
              <T tone="title" accessibilityRole="header">{open === 0 ? 'Day cleared.' : `${open} mission${open === 1 ? '' : 's'} left`}</T>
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
              </View>
              <View style={{ paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line }}>
                {open === 0
                  ? <T tone="small">{state.day.off ? 'Your streak starts counting again tomorrow.' : `${streak} day streak. Come back tomorrow for new missions.`}</T>
                  : state.cycle === 0
                    ? <T tone="small">Your first day is free. From tomorrow, a missed mission opens the <T tone="strong" color="#FF6B81" style={{ fontSize: 14 }}>Penalty Zone</T>.</T>
                    : <T tone="small">Miss one and tomorrow opens in the <T tone="strong" color="#FF6B81" style={{ fontSize: 14 }}>Penalty Zone</T>.</T>}
              </View>
            </SystemWindow>
          )}
        </Enter>

        <Pressable accessibilityRole="button" onPress={openPhysique} style={({ pressed }) => ({ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: C.edge, backgroundColor: C.steel, opacity: pressed ? 0.7 : 1 })}>
          <View><T tone="mute">Training toward</T><T tone="strong" style={{ fontSize: 17, lineHeight: 24 }}>{plan.name}, {plan.splits.length} days a week</T></View>
          <Chevron />
        </Pressable>
      </ScrollView>
    </View>
  );
}
