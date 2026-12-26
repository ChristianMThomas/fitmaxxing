import { View } from 'react-native';
import Svg, { G, Polygon } from 'react-native-svg';
import type { Physique, Zone } from '../data/types';
import { C } from './theme';

// Half a body, front view. It is mirrored for the other side, then stretched to each physique's proportions.
const PARTS: [Zone | null, string][] = [
  ['back', '72,107 64,96 66,124 72,150 81,156 77,130 79,110'], ['arms', '47,102 40,122 38,142 48,146 57,128 59,99'],
  ['arms', '38,146 32,172 34,192 42,192 48,150'], [null, '92,46 100,46 100,58 90,58'], [null, '100,56 82,58 66,68 100,70'],
  ['chest', '99,72 68,72 64,90 74,106 99,102'], ['sh', '66,68 50,74 42,92 48,104 60,98 66,82'],
  ['abs', '99,106 82,109 80,130 84,158 99,164'], ['abs', '99,168 84,162 72,154 70,172 99,184'],
  ['legs', '98,188 70,176 64,208 70,250 88,252 97,214'], ['legs', '87,257 70,255 68,284 74,316 84,316 90,284'],
];

function points(index: number, raw: string, b: Physique['body']) {
  return raw.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    let d = 100 - x;
    if (index === 1 || index === 2) {
      const center = index === 1 ? 52 : 60;
      d = 52 * b.s + (center - 52) + (d - center) * b.a;
    } else if (index >= 9) {
      d = 2 + (d - 2) * b.l;
    } else if (index !== 3) {
      const down = Math.min(1, Math.max(0, (y - 90) / 66));
      d *= b.s + (b.w - b.s) * down;
    }
    return `${(100 - d).toFixed(1)},${y}`;
  }).join(' ');
}

export function BodyOutline({ physique, height }: { physique: Physique; height: number }) {
  const half = PARTS.map(([zone, raw], i) => (
    <Polygon key={i} points={points(i, raw, physique.body)} fill={zone && physique.body.zones.includes(zone) ? C.rail : '#0D2B57'} />
  ));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${physique.name} body outline. Lit up: ${physique.focus.toLowerCase()}`} style={{ alignSelf: 'center' }}>
      <Svg width={height * 0.8} height={height} viewBox="-30 0 260 325">
        <G stroke="#7CCBFF" strokeWidth={1} strokeLinejoin="round">
          <Polygon points="100,12 88,16 85,30 91,44 100,49 109,44 115,30 112,16" fill="#0D2B57" />
          <G>{half}</G>
          <G transform="translate(200 0) scale(-1 1)">{half}</G>
        </G>
      </Svg>
    </View>
  );
}
