// Downtown's three big surfaces (v5.25, D587; renovation-art.ts `surfacesOf` says when each shows): the green wainscot with its gold rail (I), the hardwood floor (II), the brass counter front
// and the pools of lamp light on the floor (III). Each is a large area so a level reads at phone size; every panel, board and band is 6 pt or more. All are memoised on primitives.
import { memo } from 'react';
import { Defs, Ellipse, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { D, INK, P, pts } from './projection';
import { brassPanels, floorBoards, wainscotPanels } from './renovation-art';

const GREEN = '#2F6B4A';
const GREEN_LIGHT = '#3E8A60';
const GREEN_DARK = '#1F4A33';
const GOLD = '#E3B94E';
const GOLD_DARK = '#9C7A2E';
const BRASS = '#D9A93F';
const BRASS_LIGHT = '#F5D882';
const BRASS_DARK = '#8F6A1F';

/** Wainscot height (room z) and the rail's. */
const WZ = 46;

/**
 * The wainscot: dark green raised panels round the back wall and the left wall, a plinth at the foot and a gold chair rail on top (room x `x0` to `x1`, the walls' depth 0 to the back wall).
 * Behind everything on the walls; the oven bank, the prep bench and the wall decor stand over it.
 */
export const Wainscot = memo(function Wainscot({ x0, x1 }: { x0: number; x1: number }) {
  const { back: backN, side: sideN } = wainscotPanels(x0, x1);
  const bw = (x1 - x0) / backN;
  const sw = D / sideN;
  return (
    <G>
      {/* back wall: field, panels, plinth, rail */}
      <Polygon points={pts([P(x0, D, 0), P(x1, D, 0), P(x1, D, WZ), P(x0, D, WZ)])} fill={GREEN} />
      {Array.from({ length: backN }).map((_, i) => {
        const a = x0 + i * bw + 4;
        const b = x0 + (i + 1) * bw - 4;
        return (
          <G key={i}>
            <Polygon points={pts([P(a, D, 9), P(b, D, 9), P(b, D, WZ - 8), P(a, D, WZ - 8)])} fill={GREEN_LIGHT} stroke={GREEN_DARK} strokeWidth={1} />
            <Polygon
              points={pts([P(a + 3, D, 12), P(b - 3, D, 12), P(b - 3, D, WZ - 11), P(a + 3, D, WZ - 11)])}
              fill="none"
              stroke={GREEN_DARK}
              strokeWidth={0.8}
              opacity={0.7}
            />
          </G>
        );
      })}
      <Polygon points={pts([P(x0, D, 0), P(x1, D, 0), P(x1, D, 6), P(x0, D, 6)])} fill={GREEN_DARK} />
      <Polygon points={pts([P(x0, D, WZ - 5), P(x1, D, WZ - 5), P(x1, D, WZ + 1), P(x0, D, WZ + 1)])} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
      <Polygon points={pts([P(x0, D, WZ - 1), P(x1, D, WZ - 1), P(x1, D, WZ + 1), P(x0, D, WZ + 1)])} fill="#fff" opacity={0.45} />
      {/* left wall: the same panels running back into the room */}
      <Polygon points={pts([P(x0, 0, 0), P(x0, D, 0), P(x0, D, WZ), P(x0, 0, WZ)])} fill={GREEN} />
      {Array.from({ length: sideN }).map((_, i) => {
        const a = i * sw + 4;
        const b = (i + 1) * sw - 4;
        return (
          <Polygon
            key={i}
            points={pts([P(x0, a, 9), P(x0, b, 9), P(x0, b, WZ - 8), P(x0, a, WZ - 8)])}
            fill={GREEN_LIGHT}
            stroke={GREEN_DARK}
            strokeWidth={1}
          />
        );
      })}
      <Polygon points={pts([P(x0, 0, 0), P(x0, D, 0), P(x0, D, 6), P(x0, 0, 6)])} fill={GREEN_DARK} />
      <Polygon points={pts([P(x0, 0, WZ - 5), P(x0, D, WZ - 5), P(x0, D, WZ + 1), P(x0, 0, WZ + 1)])} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
    </G>
  );
});

/**
 * Downtown's hardwood floor: 22-wide honey boards running back into the room in four tones, staggered end seams, a dark baseboard along the walls and a dark inlay line a step in from the edge.
 * Over the floor and its tiles, under everything that stands on it.
 */
export const HardwoodFloor = memo(function HardwoodFloor({ x0, x1 }: { x0: number; x1: number }) {
  const tones = ['#C48A4F', '#B87C42', '#CD9660', '#B07440'];
  const n = floorBoards(x0, x1);
  const w = (x1 - x0) / n;
  const seams = [28, 56, 84];
  return (
    <G>
      <Polygon points={pts([P(x0, 0), P(x1, 0), P(x1, D), P(x0, D)])} fill="#6B4226" />
      {Array.from({ length: n }).map((_, i) => {
        const a = x0 + i * w;
        const b = a + w;
        return (
          <G key={i}>
            <Polygon points={pts([P(a + 0.5, 0), P(b - 0.5, 0), P(b - 0.5, D), P(a + 0.5, D)])} fill={tones[i % tones.length]} />
            {seams.map((sy, j) => {
              const y = sy + ((i * 17 + j * 9) % 14) - 7;
              const [ax, ay] = P(a + 0.5, y);
              const [bx, by] = P(b - 0.5, y);
              return <Path key={j} d={`M${ax} ${ay} L${bx} ${by}`} stroke="#6B4226" strokeWidth={0.9} />;
            })}
          </G>
        );
      })}
      <Polygon points={pts([P(x0, 6), P(x0 + 6, 6), P(x0 + 6, D - 6), P(x0, D - 6)])} fill="#5A3620" opacity={0.55} />
      <Polygon points={pts([P(x1 - 6, 6), P(x1, 6), P(x1, D - 6), P(x1 - 6, D - 6)])} fill="#5A3620" opacity={0.55} />
      <Path d={`M${P(x0 + 10, 8)[0]} ${P(x0 + 10, 8)[1]} L${P(x1 - 10, 8)[0]} ${P(x1 - 10, 8)[1]}`} stroke="#4A2C18" strokeWidth={1.2} opacity={0.7} />
      <Polygon points={pts([P(x0, D - 6), P(x1, D - 6), P(x1, D), P(x0, D)])} fill="#4A2C18" />
      {/* D598: a warm varnish over the boards, so level II's floor reads as one new surface and never as the old tiles under it */}
      <Polygon points={pts([P(x0, 0), P(x1, 0), P(x1, D), P(x0, D)])} fill="#E8A24A" opacity={0.16} />
    </G>
  );
});

/**
 * Downtown's brass counter front (renovation III): a bright rail along the top edge and the whole front panel in four raised brass panels (screen x from `x0` to `x1`; `bandY` is the rail's
 * centre, `footY` the panel's foot). Over the counter's front, under the people at it.
 */
export const BrassCounter = memo(function BrassCounter({ x0, x1, bandY, footY }: { x0: number; x1: number; bandY: number; footY: number }) {
  const w = x1 - x0;
  const n = brassPanels(w);
  const pw = w / n;
  const top = bandY + 3.2;
  const h = footY - top;
  return (
    <G>
      <Rect x={x0} y={top} width={w} height={h} fill={BRASS} stroke={INK} strokeWidth={1} />
      {Array.from({ length: n }).map((_, i) => (
        <G key={i}>
          <Rect x={x0 + i * pw + 3} y={top + 3} width={pw - 6} height={Math.max(6, h - 8)} rx={1.5} fill={BRASS_LIGHT} stroke={BRASS_DARK} strokeWidth={0.9} />
          <Path d={`M${x0 + i * pw + 5} ${top + 5.5} H${x0 + (i + 1) * pw - 5}`} stroke="#fff" strokeWidth={0.9} opacity={0.7} />
        </G>
      ))}
      <Rect x={x0} y={footY - 4} width={w} height={4} fill={BRASS_DARK} stroke={INK} strokeWidth={0.9} />
      <Rect x={x0 - 1.5} y={bandY - 3.2} width={w + 3} height={6.4} rx={3.2} fill={BRASS_LIGHT} stroke={INK} strokeWidth={1} />
      <Path d={`M${x0 + 3} ${bandY - 1.2} H${x1 - 3}`} stroke="#fff" strokeWidth={1.1} opacity={0.85} />
    </G>
  );
});

/** The pools of lamp light on the floor (renovation III): a warm gold glow under each table, `rx` wide and a third as tall. Soft-edged, over the floor and under what stands on it. */
export const LightPools = memo(function LightPools({ spots }: { spots: string }) {
  // spots: `cx,cy,rx` triples joined by `;` (a string so the memo keys on a primitive)
  const list = spots
    .split(';')
    .filter(Boolean)
    .map((t) => t.split(',').map(Number));
  return (
    <G>
      <Defs>
        <RadialGradient id="renoPool" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFF3C0" stopOpacity={1} />
          <Stop offset="0.6" stopColor="#FFD56A" stopOpacity={0.85} />
          <Stop offset="1" stopColor="#FFC531" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {/* D598: on the wood the glow was faint: a warm ellipse with a soft edge under each table, and a brighter one inside it */}
      {list.map(([cx, cy, rx], i) => (
        <G key={i}>
          <Ellipse cx={cx} cy={cy} rx={rx * 1.15} ry={rx * 0.48} fill="url(#renoPool)" />
          <Ellipse cx={cx} cy={cy} rx={rx * 0.6} ry={rx * 0.25} fill="#FFF3C0" opacity={0.55} />
        </G>
      ))}
    </G>
  );
});
