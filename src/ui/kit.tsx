import * as Haptics from 'expo-haptics';
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, LayoutChangeEvent, PanResponder, Platform, Pressable, StyleProp,
  StyleSheet, Text as RNText, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C, F } from './theme';

const native = Platform.OS !== 'web';
/** Taps you can feel. Does nothing in the browser. */
export const buzz = {
  light: () => { if (native) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); },
  heavy: () => { if (native) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); },
  success: () => { if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
};

export function useReduceMotion() {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => live && setReduce(v), () => live && setReduce(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { live = false; sub.remove(); };
  }, []);
  return reduce;
}

type Tone = 'body' | 'soft' | 'mute' | 'small' | 'strong' | 'title' | 'head';
export function T({ tone = 'body', color, style, ...p }: TextProps & { tone?: Tone; color?: string }) {
  return <RNText maxFontSizeMultiplier={1.3} {...p} style={[tones[tone], color ? { color } : null, style]} />;
}
const glow = (color: string): TextStyle => ({ textShadowColor: color, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 });
export const glows = { blue: glow('rgba(80,180,255,0.75)'), red: glow('rgba(255,63,94,0.8)'), gold: glow('rgba(255,209,102,0.8)') };
const tones = StyleSheet.create({
  body: { fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: C.text },
  soft: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.soft },
  mute: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.mute },
  small: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.soft },
  strong: { fontFamily: F.bold, fontSize: 16, lineHeight: 22, color: C.text },
  title: { fontFamily: F.wide, fontSize: 23, lineHeight: 32, color: C.text, ...glows.blue },
  head: { fontFamily: F.wide, fontSize: 15, lineHeight: 22, color: C.text },
});

export type Mood = 'blue' | 'red' | 'gold';
const moods = {
  blue: { rail: C.rail, hot: C.hot, bg: '#060E1B', line: 'rgba(111,190,255,0.055)', tag: C.spark },
  red: { rail: C.red, hot: C.redHot, bg: '#14070D', line: 'rgba(255,110,130,0.06)', tag: C.redSoft },
  gold: { rail: '#E0A21B', hot: '#FFF1C9', bg: '#0F0C06', line: 'rgba(255,209,102,0.05)', tag: C.gold },
};

/** The slim beam of light above and below every window. */
export function Rail({ width, mood = 'blue', flip = false }: { width: number; mood?: Mood; flip?: boolean }) {
  const m = moods[mood], w = Math.max(width, 160), mid = w / 2, id = `rail-${mood}`;
  return (
    <View style={{ height: 12, zIndex: 1, transform: flip ? [{ scaleY: -1 }] : [] }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: m.rail, boxShadow: `0 0 6px ${m.rail}, 0 0 18px ${m.rail}` }} />
      {width > 0 && (
        <Svg width={w} height={12} viewBox={`0 0 ${w} 12`}>
          <Defs>
            <LinearGradient id={id} x1="0" x2="1" y1="0" y2="0">
              <Stop offset="0" stopColor={m.rail} /><Stop offset="0.5" stopColor={m.hot} /><Stop offset="1" stopColor={m.rail} />
            </LinearGradient>
          </Defs>
          <Path fill={`url(#${id})`} d={`M0 0H${w}V9L${w - 9} 3H${mid + 72}L${mid + 62} 8H${mid - 62}L${mid - 72} 3H9L0 9Z`} />
        </Svg>
      )}
    </View>
  );
}

function Knurl({ mood }: { mood: Mood }) {
  const id = `knurl-${mood}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id={id} width="17" height="10.6" patternUnits="userSpaceOnUse">
          <Path d="M0 0L17 10.6M17 0L0 10.6" stroke={moods[mood].line} strokeWidth="1" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * The system window. Every screen puts its main content in one of these.
 * With `unroll`, the two beams start together and split apart to open it.
 */
export function SystemWindow({ children, mood = 'blue', pad = 20, unroll, style }: {
  children: ReactNode; mood?: Mood; pad?: number; unroll?: Animated.Value; style?: StyleProp<ViewStyle>;
}) {
  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const m = moods[mood];
  const onInner = (e: LayoutChangeEvent) => setH(e.nativeEvent.layout.height);
  const inner = (
    <View onLayout={unroll ? onInner : undefined} style={[
      { backgroundColor: m.bg, borderWidth: 1, borderColor: m.rail + '88', paddingHorizontal: pad, paddingVertical: 28, gap: 16 },
      unroll ? { position: 'absolute', left: 0, right: 0, top: 0 } : null,
    ]}>
      <Knurl mood={mood} />
      {children}
    </View>
  );
  return (
    <View style={style} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Rail width={w} mood={mood} />
      {unroll ? (
        <Animated.View style={{ marginVertical: -12, overflow: 'hidden', height: unroll.interpolate({ inputRange: [0, 1], outputRange: [12, Math.max(h, 12)] }) }}>{inner}</Animated.View>
      ) : <View style={{ marginVertical: -12 }}>{inner}</View>}
      <Rail width={w} mood={mood} flip />
    </View>
  );
}

export function Tag({ children, mood = 'blue' }: { children: string; mood?: Mood }) {
  const color = moods[mood].tag;
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: color, paddingHorizontal: 12, paddingVertical: 4 }}>
      <RNText maxFontSizeMultiplier={1.2} style={{ fontFamily: F.wide, fontSize: 12, lineHeight: 18, letterSpacing: 1.7, color }}>{children.toUpperCase()}</RNText>
    </View>
  );
}

export function Button({ label, onPress, kind = 'main', mood = 'blue', disabled }: {
  label: string; onPress: () => void; kind?: 'main' | 'quiet' | 'text'; mood?: 'blue' | 'red'; disabled?: boolean;
}) {
  const red = mood === 'red';
  const look: ViewStyle = kind === 'main'
    ? { minHeight: 52, borderWidth: 1, borderColor: red ? '#FFD9DF' : C.hot, backgroundColor: red ? C.redButton : C.button, boxShadow: `0 0 20px ${red ? 'rgba(255,63,94,0.5)' : 'rgba(47,140,255,0.5)'}` }
    : kind === 'quiet' ? { minHeight: 48, borderWidth: 1, borderColor: red ? '#8A4553' : C.edge } : { minHeight: 44 };
  const text: TextStyle = kind === 'main'
    ? { fontFamily: F.wide, fontSize: 15, letterSpacing: 0.9, color: '#FFFFFF' }
    : { fontFamily: F.medium, fontSize: 15, color: kind === 'text' ? C.link : red ? '#FBE3E7' : '#CFE6FA' };
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={() => { buzz.light(); onPress(); }}
      style={({ pressed }) => [{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 }, look, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }]}>
      <RNText maxFontSizeMultiplier={1.3} style={[text, { textAlign: 'center' }]}>{label}</RNText>
    </Pressable>
  );
}

/** Soft light behind a screen. */
export function Glow({ color = '#0A2350', y = 0.45 }: { color?: string; y?: number }) {
  const id = `glow-${color.slice(1)}-${Math.round(y * 100)}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy={`${y * 100}%`} rx="95%" ry="45%">
          <Stop offset="0" stopColor={color} /><Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

export function Check({ on, size = 28, color = C.spark }: { on: boolean; size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderWidth: 1.5, borderColor: color, backgroundColor: on ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on && <Svg width={size * 0.64} height={size * 0.64} viewBox="0 0 18 18"><Path d="m3 9 4 4 8-9" fill="none" stroke={C.void} strokeWidth="3" /></Svg>}
    </View>
  );
}

export function Chevron({ back }: { back?: boolean }) {
  return <Svg width={20} height={20} viewBox="0 0 20 20"><Path d={back ? 'M13 3 6 10l7 7' : 'm7 3 7 7-7 7'} fill="none" stroke={C.link} strokeWidth="2" /></Svg>;
}

export function Bar({ value, color = C.spark }: { value: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: 20 }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 12, backgroundColor: i < Math.floor(value * 20 + 1e-6) ? color : '#12294A' }} />
      ))}
    </View>
  );
}

/** A short fade and rise, skipped when Reduce Motion is on. */
export function Enter({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [reduce, v]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>{children}</Animated.View>;
}

export function Slider({ label, text, value, min, max, onChange }: {
  label: string; text: string; value: number; min: number; max: number; onChange: (n: number) => void;
}) {
  const width = useRef(1);
  const from = useRef(0);
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n))));
  const live = useRef(set);
  live.current = set;
  const range = useRef({ min, max });
  range.current = { min, max };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const { min: lo, max: hi } = range.current;
      from.current = lo + (e.nativeEvent.locationX / width.current) * (hi - lo);
      live.current(from.current);
    },
    onPanResponderMove: (_, g) => {
      const { min: lo, max: hi } = range.current;
      live.current(from.current + (g.dx / width.current) * (hi - lo));
    },
  })).current;
  const part = (value - min) / (max - min);
  const step = (n: number, mark: string, what: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${what} ${label.toLowerCase()}`} onPress={() => set(value + n)}
      style={({ pressed }) => ({ width: 44, height: 44, borderWidth: 1, borderColor: C.edge, backgroundColor: pressed ? C.button : C.steel, alignItems: 'center', justifyContent: 'center' })}>
      <T style={{ fontSize: 22, lineHeight: 26, color: C.hot }}>{mark}</T>
    </Pressable>
  );
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T tone="soft">{label}</T><T tone="title">{text}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {step(-1, '−', 'Lower')}
        <View {...pan.panHandlers} onLayout={(e) => { width.current = e.nativeEvent.layout.width || 1; }}
          accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value, text }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          style={{ flex: 1, height: 44, justifyContent: 'center' }}>
          <View style={{ pointerEvents: 'none' }}>
            <View style={{ height: 4, backgroundColor: C.line }} />
            <View style={{ position: 'absolute', height: 4, width: `${part * 100}%`, backgroundColor: C.spark }} />
            <View style={{ position: 'absolute', left: `${part * 100}%`, marginLeft: -7, top: -12, width: 14, height: 28, backgroundColor: C.hot, boxShadow: `0 0 12px ${C.rail}` }} />
          </View>
        </View>
        {step(1, '+', 'Raise')}
      </View>
    </View>
  );
}

export function Choices<V extends string | number>({ items, value, onPick, label, wrap }: {
  items: { value: V; label: string; disabled?: boolean }[]; value: V; onPick: (v: V) => void; label: string; wrap?: boolean;
}) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: wrap ? 'wrap' : 'nowrap', gap: 8 }}>
      {items.map((i) => {
        const on = i.value === value;
        return (
          <Pressable key={i.value} accessibilityRole="button" accessibilityState={{ selected: on, disabled: i.disabled }} disabled={i.disabled} onPress={() => { buzz.light(); onPick(i.value); }}
            style={{ flexGrow: 1, flexShrink: 1, flexBasis: wrap ? '40%' : 0, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.hot : C.edge, backgroundColor: on ? C.button : 'transparent', opacity: i.disabled ? 0.45 : 1 }}>
            <T tone="strong" style={{ fontSize: 14, color: on ? '#FFFFFF' : '#CFE6FA' }}>{i.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
