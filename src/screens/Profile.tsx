import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CLEARS_PER_RANK_UP, dayCleared, level, liveCounters, liveStreak, nextDay, pause, RANKS, resume, totalXp,
} from '../game/engine';
import { useGame } from '../game/store';
import { Bar, Button, buzz, Chevron, Glow, glows, SystemWindow, T, Tag } from '../ui/kit';
import { auth } from '../lib/auth';
import { C, F } from '../ui/theme';
import { AccountScreen, LoginScreen } from './Account';
import { StatsScreen } from './Setup';

const ERASE_WORD = 'ERASE';

function MenuRow({ label, sub, onPress, first, danger, opens = true }: {
  label: string; sub: string; onPress: () => void; first?: boolean; danger?: boolean; opens?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${sub}`} onPress={() => { buzz.light(); onPress(); }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: first ? 0 : 1, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1 }}><T tone="strong" color={danger ? C.redSoft : undefined}>{label}</T><T tone="mute">{sub}</T></View>
      {opens && <Chevron />}
    </Pressable>
  );
}

/** Asks for a typed word first, because erasing can't be undone. */
function EraseProgress({ close }: { close: () => void }) {
  const { reset, user } = useGame();
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState('');
  const sure = typed.trim().toUpperCase() === ERASE_WORD;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#060305' }}>
      <Glow color="#3A0A18" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: insets.top + 16, paddingBottom: 16 }}>
        <SystemWindow mood="red">
          <Tag mood="red">Erase progress</Tag>
          <T tone="title" accessibilityRole="header" style={glows.red}>This can't be undone.</T>
          <T tone="soft" color="#F3D3D9">You will start over as a new player{user ? ', here and in your account' : ''}. This erases:</T>
          <View>
            {['Your rank, level and XP', 'Your streak and missions', 'Your name, height, weight and age'].map((t) => (
              <View key={t} style={{ borderTopWidth: 1, borderTopColor: '#5A2433', paddingVertical: 9 }}><T color="#FBE3E7">{t}</T></View>
            ))}
          </View>
          <View style={{ gap: 6 }}>
            <T tone="soft" color="#F3D3D9">Type {ERASE_WORD} to confirm</T>
            <TextInput value={typed} onChangeText={setTyped} accessibilityLabel={`Type ${ERASE_WORD} to confirm`} autoCapitalize="characters" autoCorrect={false} autoComplete="off" returnKeyType="done"
              style={{ minHeight: 48, paddingHorizontal: 14, backgroundColor: '#060305', borderWidth: 1, borderColor: '#B8596C', color: C.redHot, fontFamily: F.bold, fontSize: 16 }} />
          </View>
          <Button mood="red" label="Erase my progress" disabled={!sure} onPress={reset} />
          <Button kind="text" label="Keep my progress" onPress={close} />
        </SystemWindow>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Rank, level, rank progress and the three stats. */
export function StatsWindow() {
  const { state } = useGame();
  const xp = totalXp(state), lv = level(xp), c = liveCounters(state);
  const top = state.rank === RANKS.length - 1;
  const clears = state.day.rankedUp ? 0 : Math.min(CLEARS_PER_RANK_UP, state.clears + (dayCleared(state) && !state.day.off ? 1 : 0));
  const stat = (name: string, n: number, why: string, first = false) => (
    <View accessible accessibilityLabel={`${name} ${n}, ${why}`} style={{ flex: 1, borderLeftWidth: first ? 0 : 1, borderLeftColor: C.line, paddingLeft: first ? 0 : 12 }}>
      <T tone="title">{n}</T><T tone="strong" style={{ fontSize: 15 }}>{name}</T><T tone="mute" style={{ fontSize: 13, lineHeight: 18 }}>{why}</T>
    </View>
  );
  return (
    <SystemWindow mood={top ? 'gold' : 'blue'}>
      <Tag mood={top ? 'gold' : 'blue'}>Profile</Tag>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <T allowFontScaling={false} accessibilityLabel={`Rank ${RANKS[state.rank]}`} style={[{ fontFamily: F.wideBold, fontSize: 72, lineHeight: 84 }, top ? [{ color: C.gold }, glows.gold] : glows.blue]}>{RANKS[state.rank]}</T>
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
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T tone="small">Next rank, {RANKS[state.rank + 1]}</T><T tone="small">{clears} of {CLEARS_PER_RANK_UP} days cleared</T></View>
          <Bar value={clears / CLEARS_PER_RANK_UP} />
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
        {stat('Strength', c.strength, 'Workouts', true)}
        {stat('Stamina', c.stamina, 'Steps, walks')}
        {stat('Agility', c.agility, 'Stretches')}
      </View>
    </SystemWindow>
  );
}

export function Profile({ onNextDay }: { onNextDay: () => void }) {
  const { state, update, user } = useGame();
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<'main' | 'stats' | 'erase' | 'login' | 'account'>('main');
  if (view === 'stats') return <StatsScreen done={() => setView('main')} />;
  if (view === 'login') return <LoginScreen close={() => setView('main')} />;
  if (view === 'account' && user) return <AccountScreen close={() => setView('main')} />;
  if (view === 'erase') return <EraseProgress close={() => setView('main')} />;

  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.35} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: insets.top + 16, paddingBottom: 32, gap: 24 }}>
        <StatsWindow />
        <View style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.steel }}>
          <MenuRow first label="Edit my stats" sub="Height, weight, age, units" onPress={() => setView('stats')} />
          {state.paused
            ? <MenuRow label="I'm ready to train again" sub="Your training is paused" opens={false} onPress={() => update(resume)} />
            : <MenuRow label="Pause my training" sub="For when you're sick or injured" opens={false} onPress={() => update(pause)} />}
          {user
            ? <MenuRow label="Account" sub="Saved progress, log out" onPress={() => setView('account')} />
            : auth && <MenuRow label="Save my progress" sub="Log in with Apple" onPress={() => setView('login')} />}
          <MenuRow danger label="Erase my progress" sub="Start over as a new player" onPress={() => setView('erase')} />
        </View>
        {__DEV__ && (
          <View style={{ gap: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.steel, padding: 16 }}>
            <T tone="strong">Test tools</T>
            <T tone="small">Only in development. Skip a day with missions unfinished to see the Penalty Zone. Your first day is free.</T>
            <Button kind="quiet" label="Skip to tomorrow" onPress={() => { update((s) => nextDay({ ...s, dayOffset: s.dayOffset + 1 })); onNextDay(); }} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
