import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { finishPenalty, pause, RANKS, SKIP_XP_LOSS } from '../game/engine';
import { useGame } from '../game/store';
import { Button, buzz, Enter, Glow, glows, SystemWindow, T, Tag } from '../ui/kit';
import { C } from '../ui/theme';

const STEPS = [
  { name: 'Easy walk', amount: '5 min', seconds: 300 },
  { name: 'Plank', amount: '3 x 30 sec', seconds: 90 },
  { name: 'Stretch', amount: '90 sec', seconds: 90 },
];

export function Penalty({ close }: { close: () => void }) {
  const { state, update } = useGame();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(-1);
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= end) { buzz.success(); setEnd(0); }
    }, 250);
    return () => clearInterval(t);
  }, [end]);
  const begin = (i: number) => {
    if (i >= STEPS.length) { buzz.success(); update(finishPenalty); close(); return; }
    setStep(i); setNow(Date.now()); setEnd(Date.now() + STEPS[i].seconds * 1000);
  };
  const rank = state.rank;
  return (
    <View style={{ flex: 1, backgroundColor: '#060305' }}>
      <Glow color="#3A0A18" y={0.42} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 32, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, gap: 22 }}>
        <Enter>
          <SystemWindow mood="red">
            <Tag mood="red">Penalty Zone</Tag>
            <T tone="title" accessibilityRole="header" style={[{ fontSize: 24, lineHeight: 34 }, glows.red]}>{step < 0 ? 'You missed a mission yesterday.' : STEPS[step].name}</T>
            {step < 0
              ? <T tone="soft" color="#F3D3D9">{state.streak > 0 ? `Eight light minutes and your ${state.streak} day streak survives.` : 'Eight light minutes and you are back on track.'}</T>
              : <T tone="title" style={[{ fontSize: 48, lineHeight: 62 }, glows.red]}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</T>}
            <View>
              {STEPS.map((s, i) => (
                <View key={s.name} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#5A1D2B', opacity: i < step ? 0.5 : 1 }}>
                  <T>{s.name}</T><T tone="strong">{i < step ? 'Done' : s.amount}</T>
                </View>
              ))}
            </View>
            <Button mood="red" label={step < 0 ? 'Start penalty' : step === STEPS.length - 1 ? 'Finish penalty' : `Done, next is ${STEPS[step + 1].name.toLowerCase()}`} onPress={() => begin(step + 1)} />
          </SystemWindow>
        </Enter>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T tone="strong">Penalties skipped in a row</T>
            <View accessible accessibilityLabel={`${state.skips} of 3`} style={{ flexDirection: 'row', gap: 6 }}>
              {[0, 1, 2].map((i) => <View key={i} style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: C.redSoft, backgroundColor: i < state.skips ? C.red : 'transparent' }} />)}
            </View>
          </View>
          {state.skips === 2 && rank > 0 && <T tone="strong" color={C.redSoft}>Rank at risk</T>}
          <T tone="soft" color="#DDB4BC" style={{ fontSize: 15 }}>
            Skip one: your streak ends and you lose {SKIP_XP_LOSS} XP. Skip three in a row: {rank > 0 ? `you drop from ${RANKS[rank]} to ${RANKS[rank - 1]} rank` : 'you drop a rank, but never below E'}.
          </T>
        </View>
        <View style={{ gap: 6 }}>
          <Button mood="red" kind="quiet" label="I'm sick or injured" onPress={() => { update(pause); close(); }} />
          <Button kind="text" label="Do it later today" onPress={close} />
        </View>
      </ScrollView>
    </View>
  );
}
