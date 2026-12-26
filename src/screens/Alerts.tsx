import { useEffect, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import { Notice, RANKS } from '../game/engine';
import { Button, buzz, Glow, glows, SystemWindow, T, Tag, useReduceMotion } from '../ui/kit';
import { F } from '../ui/theme';

/** Full screen moment when a new rank lands. */
export function RankUp({ rank, close }: { rank: number; close: () => void }) {
  const v = useRef(new Animated.Value(1)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce !== false) return;
    buzz.success();
    v.setValue(2.2);
    Animated.spring(v, { toValue: 1, friction: 6, tension: 90, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [reduce, v]);
  const gold = rank === RANKS.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: '#03060D', justifyContent: 'center', paddingHorizontal: 32 }}>
      <Glow color={gold ? '#3A2A06' : '#0A2350'} />
      <SystemWindow mood={gold ? 'gold' : 'blue'}>
        <Tag mood={gold ? 'gold' : 'blue'}>Rank up</Tag>
        <View style={{ alignItems: 'center' }}>
          <Animated.Text allowFontScaling={false} style={[{ fontFamily: F.wideBold, fontSize: 120, lineHeight: 136, color: '#FFFFFF', transform: [{ scale: v }] }, gold ? glows.gold : glows.blue]}>{RANKS[rank]}</Animated.Text>
          <T tone="title" accessibilityRole="header">{RANKS[rank]}-rank awakened</T>
          <T tone="soft" style={{ textAlign: 'center' }}>Seven days cleared in a row.</T>
        </View>
        <Button label="Continue" onPress={close} />
      </SystemWindow>
    </View>
  );
}

/** Shown once after penalties were skipped. */
export function PenaltyNotice({ notice, close }: { notice: Notice; close: () => void }) {
  const dropped = notice.rankAfter < notice.rankBefore;
  return (
    <View style={{ flex: 1, backgroundColor: '#060305', justifyContent: 'center', paddingHorizontal: 32 }}>
      <Glow color="#3A0A18" />
      <SystemWindow mood="red">
        <Tag mood="red">{dropped ? 'Rank lost' : 'Penalty skipped'}</Tag>
        <T tone="title" accessibilityRole="header" style={glows.red}>
          {dropped ? `You dropped from ${RANKS[notice.rankBefore]} to ${RANKS[notice.rankAfter]} rank.` : notice.streakLost > 0 ? `Your ${notice.streakLost} day streak ended.` : 'You skipped a penalty.'}
        </T>
        <T tone="soft" color="#F3D3D9">
          {notice.skipped === 1 ? 'One penalty skipped' : `${notice.skipped} penalties skipped`}{notice.xpLost > 0 ? `, ${notice.xpLost} XP lost` : ''}. {dropped ? 'You can earn the rank back.' : 'A new streak starts today.'}
        </T>
        <Button mood="red" label="Continue" onPress={close} />
      </SystemWindow>
    </View>
  );
}
