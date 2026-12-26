import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Exercise, exercisesOf, MapKey, setsOf, SPLITS } from '../data/plan';
import { setSets, setsDone, splitSetsDone, toggleHabit } from '../game/engine';
import { useGame } from '../game/store';
import { Clip } from '../ui/Clip';
import { Button, buzz, Check, Chevron, Glow, SystemWindow, T, useReduceMotion } from '../ui/kit';
import { BLANKS, CLIPS, MAPS } from '../ui/media';
import { C } from '../ui/theme';

export const REST_SECONDS = 90;

function Tabs({ items, value, onPick }: { items: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line }}>
      {items.map((n, i) => (
        <Pressable key={n} accessibilityRole="tab" accessibilityState={{ selected: i === value }} onPress={() => { buzz.light(); onPick(i); }}
          style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: i === value ? C.spark : 'transparent' }}>
          <T tone="strong" color={i === value ? '#FFFFFF' : C.mute} style={{ fontSize: 15 }}>{n}</T>
        </Pressable>
      ))}
    </View>
  );
}

const Heading = ({ children }: { children: string }) => (
  <T tone="strong" color={C.link} accessibilityRole="header" style={{ marginTop: 22, marginBottom: 8 }}>{children}</T>
);

export function WorkoutList({ split, onSplit, open }: { split: number; onSplit: (i: number) => void; open: (index: number) => void }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const plan = SPLITS[split], all = exercisesOf(split), day = state.day;
  const isDone = (e: Exercise) => setsDone(day, split, e.id) >= e.sets;
  const next = all.findIndex((e) => !isDone(e));
  const done = splitSetsDone(day, split);
  const row = (e: Exercise) => (
    <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.label}, ${setsDone(day, split, e.id)} of ${e.sets} sets done`} onPress={() => open(all.indexOf(e))}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
      <Image source={MAPS[e.map]} style={{ width: 60, height: 60, borderWidth: 1, borderColor: C.line }} />
      <View style={{ flex: 1, gap: 2 }}>
        <T tone="strong">{e.name}</T>
        <T tone="small">{e.label}{e.clip ? '  ·  Clip' : ''}</T>
      </View>
      {!isDone(e) && setsDone(day, split, e.id) > 0 && <T tone="small" color={C.link}>{setsDone(day, split, e.id)} of {e.sets}</T>}
      <Check on={isDone(e)} />
    </Pressable>
  );
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.3} />
      <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 12 }}>
        <T tone="title" accessibilityRole="header">Scholar Warrior</T>
        <T tone="soft" style={{ fontSize: 15 }}>4 day split</T>
        <Tabs items={SPLITS.map((_, i) => `Day ${i + 1}`)} value={split} onPick={onSplit} />
      </View>
      <ScrollView key={split} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 }}>
        <SystemWindow pad={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: -10 }}>
            <View style={{ flex: 1, gap: 8 }}>
              <T tone="title" style={{ fontSize: 20, lineHeight: 27 }}>{plan.name}</T>
              <T tone="soft" style={{ fontSize: 15 }}>{all.length} exercises{'\n'}{done} of {setsOf(split)} sets done</T>
            </View>
            <View accessible accessibilityRole="image" accessibilityLabel="Muscles trained on this day, lit in blue" style={{ gap: 4 }}>
              {plan.maps.map((m) => <Image key={m} source={MAPS[m]} style={plan.maps.length > 1 ? { width: 108, height: 108 } : { width: 172, height: 172 }} />)}
            </View>
          </View>
        </SystemWindow>
        {plan.sections.map((s) => (
          <View key={s.title}>
            {s.title !== 'Workout' ? <Heading>{s.title}</Heading> : <View style={{ height: 16 }} />}
            {s.title === 'Every gym day' && (
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: day.steps }} accessibilityLabel="10,000 morning steps" onPress={() => { buzz.light(); update((g) => toggleHabit(g, 'steps')); }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, borderTopWidth: 1, borderTopColor: C.line }}>
                <View style={{ flex: 1, gap: 2 }}><T tone="strong">Morning steps</T><T tone="small">10,000, ticked by hand for now</T></View>
                <Check on={day.steps} />
              </Pressable>
            )}
            {s.exercises.map(row)}
          </View>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
        <Button label={next < 0 ? `Day ${split + 1} cleared` : `${done ? 'Continue' : 'Start'} day ${split + 1}`} onPress={() => open(Math.max(next, 0))} />
      </View>
    </View>
  );
}

function LitMap({ map, label }: { map: MapKey; label: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) { v.setValue(1); return; }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 1100, delay: 300, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [map, reduce, v]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Muscles worked, lit in blue: ${label}`} style={{ height: '100%', aspectRatio: 1 }}>
      <Image source={BLANKS[map]} style={{ width: '100%', height: '100%' }} />
      <Animated.Image source={MAPS[map]} style={{ position: 'absolute', width: '100%', height: '100%', opacity: v }} />
    </View>
  );
}

const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

export function ExerciseScreen({ split, index, go, back }: { split: number; index: number; go: (i: number) => void; back: () => void }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const all = exercisesOf(split), e = all[index];
  const count = setsDone(state.day, split, e.id);
  const perGrip = e.sets / (e.grips?.length ?? 1);
  const [grip, setGrip] = useState(() => Math.min(Math.floor(count / perGrip), (e.grips?.length ?? 1) - 1));
  const [showMap, setShowMap] = useState(false);
  const [restEnd, setRestEnd] = useState(0);
  const [now, setNow] = useState(Date.now);
  const rest = Math.max(0, Math.ceil((restEnd - now) / 1000));

  useEffect(() => {
    if (!restEnd) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= restEnd) { buzz.success(); setRestEnd(0); }
    }, 250);
    return () => clearInterval(t);
  }, [restEnd]);

  const finished = count >= e.sets, last = index === all.length - 1;
  const put = (n: number) => {
    update((s) => setSets(s, split, e.id, n));
    if (n < e.sets) setGrip(Math.floor(n / perGrip));
  };
  const act = () => {
    if (restEnd) { setRestEnd(0); return; }
    if (finished) {
      const next = all.findIndex((x, i) => i > index && setsDone(state.day, split, x.id) < x.sets);
      if (next >= 0) go(next); else if (last || splitSetsDone(state.day, split) >= setsOf(split)) back(); else go(index + 1);
      return;
    }
    buzz.heavy();
    put(count + 1);
    if (count + 1 < e.sets) { setNow(Date.now()); setRestEnd(Date.now() + REST_SECONDS * 1000); }
  };
  const clip = e.clip && !showMap ? CLIPS[e.clip] : null;
  const label = restEnd ? `Rest ${clock(rest)}, tap to skip`
    : finished ? (splitSetsDone(state.day, split) >= setsOf(split) ? `Finish day ${split + 1}` : last ? 'Back to the list' : 'Next exercise')
      : `Set ${(count % perGrip) + 1} done`;

  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Glow color="#09204A" y={0.35} />
      <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Back to day ${split + 1}`} onPress={back} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingRight: 16 }}>
          <Chevron back /><T color={C.link} style={{ fontSize: 15 }}>Day {split + 1}</T>
        </Pressable>
        <T tone="mute">{index + 1} of {all.length}</T>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 14 }}>
        <T tone="title" accessibilityRole="header">{e.name}</T>
        <SystemWindow pad={0}>
          <View style={{ height: 330, marginVertical: -22, alignItems: 'center', backgroundColor: clip ? '#000' : '#02040B' }}>
            {clip ? <Clip key={e.clip} {...clip} label={`${e.name} form clip`} style={{ height: 330, width: 186 }} /> : <LitMap map={e.map} label={e.muscles} />}
            {e.clip ? (
              <View style={{ position: 'absolute', right: 10, bottom: 14, borderWidth: 1, borderColor: C.edge, backgroundColor: C.steel }}>
                {['Clip', 'Muscles'].map((n, i) => {
                  const on = showMap === (i === 1);
                  return (
                    <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setShowMap(i === 1)} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: on ? C.button : 'transparent' }}>
                      <T tone="strong" style={{ fontSize: 14 }} color={on ? '#FFFFFF' : C.mute}>{n}</T>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={{ position: 'absolute', right: 10, top: 14, borderWidth: 1, borderColor: C.edge, backgroundColor: C.steel, paddingHorizontal: 10, paddingVertical: 3 }}><T tone="small">Video coming</T></View>
            )}
          </View>
        </SystemWindow>
        <T tone="mute" style={{ fontSize: 15 }}>Works: <T tone="strong" color={C.link} style={{ fontSize: 15 }}>{e.muscles}</T></T>
        {e.grips && <Tabs items={e.grips} value={grip} onPick={setGrip} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {Array.from({ length: perGrip }, (_, k) => {
            const n = grip * perGrip + k, on = n < count, isNow = n === count;
            return (
              <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Set ${k + 1}, ${e.reps} reps`}
                onPress={() => { buzz.light(); setRestEnd(0); put(on ? n : n + 1); }}
                style={{ flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, borderWidth: 1, borderColor: isNow ? C.spark : C.line, backgroundColor: isNow ? '#0B2348' : C.steel }}>
                <Check on={on} size={24} />
                <View style={{ flexShrink: 1 }}><T tone="strong" style={{ fontSize: 15, lineHeight: 19 }}>Set {k + 1}</T><T tone="small" style={{ fontSize: 13, lineHeight: 17 }}>{e.reps.length > 2 ? e.reps : `${e.reps} reps`}</T></View>
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: 8 }}>
          {e.steps.map((t, i) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12 }}>
              <T tone="head" color={C.spark} style={{ width: 16 }}>{i + 1}</T><T style={{ flex: 1, fontSize: 15 }}>{t}</T>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) }}>
        <Button label={label} kind={restEnd ? 'quiet' : 'main'} onPress={act} />
      </View>
    </View>
  );
}
