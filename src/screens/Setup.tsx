import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GOAL_AT_70_INCHES, SPLITS } from '../data/plan';
import { Stats } from '../game/engine';
import { useGame } from '../game/store';
import { Button, Choices, Enter, Glow, Slider, SystemWindow, T, Tag } from '../ui/kit';
import { SCHOLAR } from '../ui/media';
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

const Row = ({ a, b }: { a: string; b: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line }}>
    <T tone="mute" style={{ fontSize: 15 }}>{a}</T><T tone="strong" style={{ fontSize: 15, flexShrink: 1, textAlign: 'right' }}>{b}</T>
  </View>
);

/** Used at the end of setup, and as the Physique tab. */
export function PhysiqueScreen({ setup }: { setup?: boolean }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const { height, metric } = state.stats;
  const [lo, hi] = GOAL_AT_70_INCHES.map((lb) => {
    const own = lb * (height / 70) ** 2;
    return Math.round(metric ? own * KG : own);
  });
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Glow color="#0B2A5E" y={0.35} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 16, paddingBottom: 24, gap: 14 }}>
        <View>
          <T tone="mute">Dream physique</T>
          <T tone="title" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 36 }}>Scholar Warrior</T>
          <T tone="soft">Fuller and balanced, nothing oversized</T>
        </View>
        <Image source={SCHOLAR} accessibilityLabel="Scholar Warrior: spiky black hair, black glasses, white henley shirt" style={{ height: 380, width: 210, alignSelf: 'center' }} />
        <View>
          <Row a="Goal weight at your height" b={`${lo} to ${hi} ${metric ? 'kg' : 'lb'}`} />
          <Row a="How reachable" b="Years of work" />
          {SPLITS.map((s, i) => <Row key={s.name} a={`Day ${i + 1}`} b={s.name} />)}
          <Row a="Every gym day" b="10,000 steps, pull-ups" />
        </View>
        <T tone="mute">Goal weight is a rough estimate. 14 more physiques, and 3 and 5 day splits, are coming later.</T>
      </ScrollView>
      {setup && (
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16), gap: 2 }}>
          <Button label="Set as my target" onPress={() => update((g) => ({ ...g, phase: 'app' }))} />
          <Button label="Change my stats" kind="text" onPress={() => update((g) => ({ ...g, phase: 'stats' }))} />
        </View>
      )}
    </View>
  );
}
