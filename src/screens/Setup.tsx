import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { goalAt, PHYSIQUES, physiqueOf, PLANNED_TOTAL, recommend } from '../data/physiques/index.ts';
import { beginGame, Stats, switchPhysique } from '../game/engine';
import type { Physique } from '../data/types';
import { useGame } from '../game/store';
import { Button, Choices, Enter, Glow, Slider, SystemWindow, T, Tag } from '../ui/kit';
import { BodyOutline } from '../ui/BodyOutline';
import { CHARACTERS } from '../ui/media';
import { C } from '../ui/theme';

const KG = 0.45359237, CM = 2.54;

/** Used during setup, and from the Profile tab, which passes `done`. */
export function StatsScreen({ done }: { done?: () => void }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const s = state.stats;
  const set = (p: Partial<Stats>) => update((g) => ({ ...g, stats: { ...g.stats, ...p } }));
  const heightCm = Math.round(s.height * CM), weightKg = Math.round(s.weight * KG);
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Glow />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 32, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
        <Enter>
          <SystemWindow pad={18}>
            <Tag>Your stats</Tag>
            <T tone="title" accessibilityRole="header">{done ? 'Edit your stats' : 'Build your player'}</T>
            <Choices label="Units" value={s.metric ? 1 : 0} onPick={(v) => set({ metric: v === 1 })} items={[{ value: 0, label: 'ft, lb' }, { value: 1, label: 'cm, kg' }]} />
            {s.metric
              ? <Slider label="Height" text={`${heightCm} cm`} value={heightCm} min={137} max={213} onChange={(n) => set({ height: n / CM })} />
              : <Slider label="Height" text={`${Math.floor(Math.round(s.height) / 12)}'${Math.round(s.height) % 12}"`} value={Math.round(s.height)} min={54} max={84} onChange={(n) => set({ height: n })} />}
            {s.metric
              ? <Slider label="Weight" text={`${weightKg} kg`} value={weightKg} min={36} max={181} onChange={(n) => set({ weight: n / KG })} />
              : <Slider label="Weight" text={`${Math.round(s.weight)} lb`} value={Math.round(s.weight)} min={80} max={400} onChange={(n) => set({ weight: n })} />}
            <Slider label="Age" text={String(s.age)} value={s.age} min={18} max={80} onChange={(n) => set({ age: n })} />
            <T tone="soft">Time spent lifting</T>
            <Choices label="Time spent lifting" value={s.lifting} onPick={(v) => set({ lifting: v })} items={[{ value: 0, label: 'Under 1 yr' }, { value: 1, label: '1 to 3 yrs' }, { value: 2, label: '3+ yrs' }]} />
            {done
              ? <Button label="Done" onPress={done} />
              : <Button label="Choose your physique" onPress={() => update((g) => ({ ...g, phase: 'physique' }))} />}
          </SystemWindow>
        </Enter>
      </ScrollView>
    </View>
  );
}

export const Row = ({ a, b }: { a: string; b: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line }}>
    <T tone="mute" style={{ fontSize: 15 }}>{a}</T><T tone="strong" style={{ fontSize: 15, flexShrink: 1, textAlign: 'right' }}>{b}</T>
  </View>
);

/** The goal weight range at the player's height, in their units. */
export function goalRange(plan: Physique, { height, metric }: Stats) {
  const [lo, hi] = goalAt(plan, height).map((lb) => Math.round(metric ? lb * KG : lb));
  return `${lo} to ${hi} ${metric ? 'kg' : 'lb'}`;
}

/** Used at the end of setup, and as the Physique tab. */
export function PhysiqueScreen({ setup }: { setup?: boolean }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const { height, weight } = state.stats;
  const best = recommend(height, weight);
  const [shown, setShown] = useState(setup ? best : state.physique);
  const plan = physiqueOf(shown), picture = CHARACTERS[shown], current = !setup && shown === state.physique;
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Glow color="#0B2A5E" y={0.35} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 16, paddingBottom: 24, gap: 14 }}>
        <Choices wrap label="Physiques" value={shown} onPick={setShown} items={PHYSIQUES.map((p) => ({ value: p.id, label: p.name }))} />
        <View>
          <T tone="mute">Dream physique{current ? ', your target' : shown === best ? ', recommended for you' : ''}</T>
          <T tone="title" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 36 }}>{plan.name}</T>
          <T tone="soft">{plan.look}</T>
        </View>
        {picture
          ? <Image source={picture} accessibilityLabel={`${plan.name} character`} style={{ height: 380, width: 210, alignSelf: 'center' }} />
          : <BodyOutline physique={plan} height={340} />}
        <View>
          <Row a="Goal weight at your height" b={goalRange(plan, state.stats)} />
          <Row a="How reachable" b={plan.reach} />
          <Row a="Trains most" b={plan.focus} />
          {plan.calories && <Row a="Calories" b={`${plan.calories.toLocaleString("en-US")} a day`} />}
          {plan.splits.map((s, i) => <Row key={s.name} a={`Day ${i + 1}`} b={s.name} />)}
          <Row a="Cardio" b={plan.cardio} />
        </View>
        <T tone="mute">Goal weight is a rough estimate. {PLANNED_TOTAL - PHYSIQUES.length} more physiques are coming later.</T>
      </ScrollView>
      {setup && (
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16), gap: 2 }}>
          <Button label="Set as my target" onPress={() => update((g) => beginGame(g, shown))} />
          <Button label="Change my stats" kind="text" onPress={() => update((g) => ({ ...g, phase: 'stats' }))} />
        </View>
      )}
      {!setup && !current && (
        <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
          <T tone="small" style={{ textAlign: 'center', marginBottom: 8 }}>Starts at day 1. XP, rank and streak stay.</T>
          <Button label={`Switch to ${plan.name}`} onPress={() => update((g) => switchPhysique(g, shown))} />
        </View>
      )}
    </View>
  );
}
