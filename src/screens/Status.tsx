import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CLEARS_PER_RANK_UP, dayCleared, level, liveCounters, liveStreak, nextDay, pause, RANKS, resume, totalXp,
} from '../game/engine';
import { useGame } from '../game/store';
import { Bar, Button, Glow, glows, SystemWindow, T, Tag } from '../ui/kit';
import { C, F } from '../ui/theme';

export function Status({ onNextDay }: { onNextDay: () => void }) {
  const { state, update, reset } = useGame();
  const insets = useSafeAreaInsets();
  const [sure, setSure] = useState(false);
  const xp = totalXp(state), lv = level(xp), c = liveCounters(state);
  const top = state.rank === RANKS.length - 1;
  const clears = state.day.rankedUp ? 0 : Math.min(CLEARS_PER_RANK_UP, state.clears + (dayCleared(state) && !state.day.off ? 1 : 0));
  const stat = (name: string, n: number, why: string) => (
    <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line }}>
      <View style={{ flex: 1 }}><T tone="strong">{name}</T><T tone="mute">{why}</T></View>
      <T tone="title">{n}</T>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.35} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 32, paddingTop: insets.top + 24, paddingBottom: 32, gap: 24 }}>
        <SystemWindow mood={top ? 'gold' : 'blue'}>
          <Tag mood={top ? 'gold' : 'blue'}>Status</Tag>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <T allowFontScaling={false} style={[{ fontFamily: F.wideBold, fontSize: 72, lineHeight: 84 }, top ? [{ color: C.gold }, glows.gold] : glows.blue]}>{RANKS[state.rank]}</T>
            <View style={{ flex: 1 }}>
              <T tone="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{state.name || 'Player'}</T>
              <T tone="soft">Level {lv.level}</T>
              <T tone="soft">{liveStreak(state)} day streak</T>
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T tone="small">Next level</T><T tone="small">{lv.into} of {lv.need} XP</T></View>
            <Bar value={lv.into / lv.need} />
          </View>
          {!top && (
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T tone="small">Next rank, {RANKS[state.rank + 1]}</T><T tone="small">{clears} of {CLEARS_PER_RANK_UP} days cleared in a row</T></View>
              <Bar value={clears / CLEARS_PER_RANK_UP} />
            </View>
          )}
          <View>
            {stat('Strength', c.strength, 'Finished workouts')}
            {stat('Stamina', c.stamina, 'Step and walk missions')}
            {stat('Agility', c.agility, 'Stretch missions')}
          </View>
        </SystemWindow>
        {state.paused
          ? <Button kind="quiet" label="I'm ready to train again" onPress={() => update(resume)} />
          : <Button kind="quiet" label="I'm sick or injured, pause my training" onPress={() => update(pause)} />}
        <View style={{ gap: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.steel, padding: 16 }}>
          <T tone="strong">Test tools</T>
          <T tone="small">Only in this test version. Skip a day with missions unfinished to see the Penalty Zone. Your first day is free.</T>
          <Button kind="quiet" label="Skip to tomorrow" onPress={() => { update((s) => nextDay({ ...s, dayOffset: s.dayOffset + 1 })); onNextDay(); }} />
          <Button kind="quiet" label={sure ? 'Tap again to erase everything' : 'Start over'} onPress={() => { if (sure) reset(); else setSure(true); }} />
        </View>
      </ScrollView>
    </View>
  );
}
