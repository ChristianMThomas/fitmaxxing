import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '../game/store';
import { auth } from '../lib/auth';
import { Button, buzz, Enter, Glow, glows, SystemWindow, T, Tag, useReduceMotion } from '../ui/kit';
import { C, F } from '../ui/theme';
import { Login } from './Account';

const L1 = 'You have been chosen.', L2 = 'Do you accept?';
const FULL = L1.length + L2.length;
const native = Platform.OS !== 'web';

function Dust({ v }: { v: Animated.Value }) {
  const dots = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.4, r = 40 + ((i * 37) % 150);
    return { size: 2 + (i % 4), x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 };
  }), []);
  return (
    <View style={{ position: 'absolute', left: '50%', top: '50%', pointerEvents: 'none' }}>
      {dots.map((d, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', width: d.size, height: d.size, borderRadius: 4, backgroundColor: '#9FE8FF', boxShadow: `0 0 10px ${C.rail}`,
          opacity: v.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
          transform: [
            { translateX: v.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, d.x, d.x * 1.15, d.x * 0.9] }) },
            { translateY: v.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, d.y, d.y * 1.1, 0] }) },
          ],
        }} />
      ))}
    </View>
  );
}

export function Opening() {
  const { update, user } = useGame();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [step, setStep] = useState<'play' | 'ask' | 'no' | 'name' | 'login' | 'awake'>('play');
  const [typed, setTyped] = useState(0);
  const [name, setName] = useState('');
  const dust = useRef(new Animated.Value(0)).current;
  const windowIn = useRef(new Animated.Value(0)).current;
  const unroll = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const stamp = useRef(new Animated.Value(1)).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const finish = () => {
    stop();
    dust.stopAnimation(() => dust.setValue(1));
    windowIn.stopAnimation(() => windowIn.setValue(1));
    unroll.stopAnimation(() => unroll.setValue(1));
    setTyped(FULL);
    setStep('ask');
  };
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) { finish(); return; }
    const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
    Animated.timing(dust, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
    later(1300, () => { buzz.heavy(); Animated.timing(windowIn, { toValue: 1, duration: 150, useNativeDriver: native }).start(); });
    later(1800, () => Animated.timing(unroll, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start());
    for (let i = 1; i <= FULL; i++) later(2150 + i * 45 + (i > L1.length ? 350 : 0), () => setTyped(i));
    later(2150 + FULL * 45 + 400, () => setStep('ask'));
    return stop;
    // The intro plays once, as soon as the Reduce Motion setting is known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const go = (next: typeof step) => {
    if (reduce) { setStep(next); return; }
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 420, useNativeDriver: native }).start();
    setStep(next);
    if (next === 'awake') {
      buzz.success();
      stamp.setValue(2.2);
      Animated.spring(stamp, { toValue: 1, friction: 6, tension: 90, useNativeDriver: native }).start();
    }
  };
  const player = name.trim();
  const asking = step === 'play' || step === 'ask';

  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: windowIn }}><Glow /></Animated.View>
      <Dust v={dust} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 32 }}>
        <Animated.View style={{ opacity: windowIn }}>
          <SystemWindow unroll={unroll} pad={22}>
            {asking && <>
              <Tag>Summons</Tag>
              <View accessible accessibilityRole="header" accessibilityLabel={`${L1} ${L2}`} style={{ minHeight: 114 }}>
                <T tone="title" style={{ fontSize: 26, lineHeight: 38 }}>{L1.slice(0, typed)}</T>
                <T tone="title" style={{ fontSize: 26, lineHeight: 38, color: C.link }}>{L2.slice(0, Math.max(0, typed - L1.length))}</T>
              </View>
              <View style={{ gap: 12, opacity: step === 'ask' ? 1 : 0, pointerEvents: step === 'ask' ? 'auto' : 'none' }}>
                <Button label="Accept" onPress={() => go('name')} />
                <Button label="Not yet" kind="quiet" onPress={() => go('no')} />
              </View>
            </>}
            {step === 'no' && <>
              <Tag>Summons</Tag>
              <T tone="title" accessibilityRole="header">The offer stays open.</T>
              <T tone="soft">Come back when you are ready to train.</T>
              <Button label="Accept now" onPress={() => go('name')} />
            </>}
            {step === 'name' && <>
              <Tag>Registration</Tag>
              <T tone="title">What should we call you?</T>
              <TextInput value={name} onChangeText={setName} maxLength={16} placeholder="Player name" placeholderTextColor={C.mute} accessibilityLabel="Player name"
                autoCorrect={false} returnKeyType="done" onSubmitEditing={() => player && go('awake')}
                style={{ minHeight: 52, paddingHorizontal: 14, backgroundColor: C.void, borderWidth: 1, borderColor: C.spark, color: '#FFFFFF', fontFamily: F.medium, fontSize: 18 }} />
              <T tone="mute">No account needed. Your progress stays on this device unless you log in.</T>
              <Button label="Continue" disabled={!player} onPress={() => go('awake')} />
              {auth && !user && <Button kind="text" label="I already have an account" onPress={() => go('login')} />}
            </>}
            {step === 'login' && <>
              <Tag>Log in</Tag>
              <T tone="title" accessibilityRole="header">Welcome back.</T>
              <T tone="soft">Log in to bring your progress to this phone.</T>
              <Login done={() => go('name')} />
              <Button kind="text" label="Back" onPress={() => go('name')} />
            </>}
            {step === 'awake' && <>
              <Tag>Awakening</Tag>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Animated.Text allowFontScaling={false} style={[{ fontFamily: F.wideBold, fontSize: 120, lineHeight: 136, color: '#FFFFFF', transform: [{ scale: stamp }] }, glows.blue]}>E</Animated.Text>
                <T tone="title" accessibilityRole="header">E-rank awakened</T>
                <T tone="soft" style={{ textAlign: 'center' }}>Welcome, {player}.{'\n'}Five ranks to climb.</T>
              </View>
              <Button label="Enter your stats" onPress={() => update((s) => ({ ...s, name: player, phase: 'stats' }))} />
            </>}
          </SystemWindow>
        </Animated.View>
      </KeyboardAvoidingView>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: C.link, opacity: flash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }), pointerEvents: 'none' }} />
      {step === 'play' && <View style={{ position: 'absolute', right: 12, top: insets.top + 12 }}><Enter><Button label="Skip" kind="text" onPress={finish} /></Enter></View>}
    </View>
  );
}
