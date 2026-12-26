import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { useReduceMotion } from './kit';

/** A silent looping clip. The poster shows until it plays, and stays if Reduce Motion is on. */
export function Clip({ video, poster, label, style }: { video: number; poster: number; label: string; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const player = useVideoPlayer(video, (p) => { p.loop = true; p.muted = true; p.audioMixingMode = 'mixWithOthers'; });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  useEffect(() => {
    if (reduce === false) player.play();
    if (reduce) player.pause();
  }, [reduce, player]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[{ overflow: 'hidden', backgroundColor: '#000' }, style]}>
      <VideoView player={player} nativeControls={false} contentFit="cover" allowsPictureInPicture={false} style={{ width: '100%', height: '100%' }} />
      {!isPlaying && <Image source={poster} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />}
    </View>
  );
}
