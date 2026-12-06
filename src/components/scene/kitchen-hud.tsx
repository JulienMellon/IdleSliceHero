// The kitchen's feedback layer (playtest 2, v4.8): a ring-timer badge over each station and the "+$X" pop that
// rides out with every departure, turning into a coin that lands on the HUD cash when the cash does.
import { memo } from 'react';
import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Departure, Station } from '../../engine/pipeline';
import { F } from '../../theme';
import { BADGE_R, placePops, POP_H, type BadgeTone, type Rect as ScreenRect } from './stations';
import { HeadFace } from './head-face';
import { GAIN_BAND_H, GAIN_PILL_H, GAIN_W } from './oven-gain';
import { HEAD_BARKS } from '../../content/heads';
import type { HeadKind } from '../../content/tuning';
import { INK, ONE_SCREEN } from './projection';
import { CONFETTI, CONFETTI_FRAMES, CONFETTI_OPACITY, confettiFills } from './ladder';
import { sayHeight } from './cameo';
import { MILE_R, bubbleWidth, bubbleX, mileLevelSize } from './moments';
import { CREST_R } from './set-flourish';

const BASIL = '#4CAF50';
const TOMATO = '#E5483A';
/** The ring's colour per tone: one entry, since every station's badge is basil (stations.ts `BadgeTone`). */
const RING: Record<BadgeTone, string> = { basil: BASIL };
const TRACK = '#E9DCC3';
const DISC = '#FFF8EA';
const OUTLINE = '#4A2A1A';
const POP_FILL = '#2E8B3E';

/** Arc path for a ring filled to step/24 (clockwise from 12 o'clock). */
function arc(cx: number, cy: number, r: number, step: number) {
  if (step <= 0) return '';
  if (step >= 24) return `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
  const a = (step / 24) * Math.PI * 2;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  return `M${cx} ${cy - r} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

const PIE_ICON = 'M-6 -4.5 Q0 -7.5 6 -4.5 L0 7.5 Z';

/** The dark ticket rail the badges hang on, so the row reads as one object instead of pasted on the awning (D346). */
export const BadgeRail = memo(function BadgeRail({ x0, x1, y, gm }: { x0: number; x1: number; y: number; gm: string | null }) {
  return (
    <G>
      <Rect x={x0} y={y - 15} width={x1 - x0} height={30} rx={15} fill={OUTLINE} opacity={0.85} />
      <Rect x={x0 + 6} y={y - 14} width={x1 - x0 - 12} height={2} rx={1} fill="#fff" opacity={0.18} />
      {/* the General Manager runs every station: one chip at the rail's left end, not three clones (D355) */}
      {gm && (
        <G transform={`translate(${x0 - 4} ${y})`}>
          <Circle cx={0} cy={0} r={11} fill="#FFF8EA" stroke={OUTLINE} strokeWidth={1.4} />
          <HeadFace kind="gm" name={gm} size={21} />
        </G>
      )}
    </G>
  );
});

/**
 * One station's badge. Memoised on primitives only (M36/M43): `step` changes at most ~8 times a second and `pulse`
 * / `nudge` / `jump` are quantised, so most frames re-render nothing. `count` is the pies in the job (or waiting,
 * "×4" for the next prep batch); `ready` pulses with a hand (tap me), and `nudge` bounces it after a missed tap;
 * `face` is the head (or GM) who runs the station, drawn as a small bust (D345), or null when the player taps it.
 */
export const StationBadge = memo(function StationBadge({
  x,
  y,
  st,
  step,
  count,
  tone,
  ready,
  pulse,
  nudge,
  face,
  faceName,
  jump,
  rank = 0,
  star = false,
}: {
  x: number;
  y: number;
  /** Which station's dial this is: its test ID (`dial-prep`), so a fixture can find the ring the Coach lights. */
  st: Station;
  step: number;
  count: string;
  tone: BadgeTone;
  ready: boolean;
  pulse: number;
  nudge: number;
  face: HeadKind | 'gm' | null;
  faceName: string;
  jump: number;
  /** The head's rank pin: 0 none, 1-3 at station Lv 25 / 50 / 100 (features/heads.ts `rankOf`). */ rank?: number;
  /** The head is Head of the Week: a gold star pin. */ star?: boolean;
}) {
  const s = (ready ? 1 + 0.12 * pulse : 1) * (1 + 0.18 * jump);
  const r = BADGE_R;
  const pillW = Math.max(18, count.length * 6.2 + 10);
  return (
    <G transform={`translate(${x} ${y})`}>
      <G testID={`dial-${st}`} transform={`scale(${s})`}>
        <Circle cx={0} cy={0} r={r + 1.5} fill={DISC} stroke={OUTLINE} strokeWidth={1.5} />
        <Circle cx={0} cy={0} r={r - 2.5} fill="none" stroke={TRACK} strokeWidth={3} />
        {step > 0 && <Path d={arc(0, 0, r - 2.5, step)} fill="none" stroke={RING[tone]} strokeWidth={3} strokeLinecap="round" />}
        <Path d={PIE_ICON} fill="#FFC531" stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
        <Path d="M-6 -4.5 Q0 -7.5 6 -4.5 L5.2 -3 Q0 -5.6 -5.2 -3 Z" fill="#E9A64B" />
        <Circle cx={-1.2} cy={-1.4} r={1.2} fill="#E8432E" />
        <Circle cx={1.4} cy={2} r={1} fill="#E8432E" />
      </G>
      {/* the count pill sits to the right of the ring (late-game batches are 4+ digits) */}
      <Rect testID={`dial-count-${st}`} x={r + 3} y={-7.5} width={pillW} height={15} rx={7.5} fill={INK} stroke="#fff" strokeWidth={1.2} />
      <SvgText x={r + 3 + pillW / 2} y={4} fontFamily={F.bold} fontSize={11} fill="#fff" textAnchor="middle">
        {count}
      </SvgText>
      {ready && (
        // a pointing hand on the ring's lower left: tap this station (bounces 1.4× after a missed tap)
        <G transform={`translate(${-r + 1} ${r - 2}) rotate(-30) scale(${1 + 0.4 * nudge})`}>
          <Path
            d="M0 -7 Q1.6 -7 1.6 -5 L1.6 -1 L5 -0.4 Q6.6 0 6.2 2 L5 6 Q4.4 7.4 3 7.4 L-2.4 7.4 Q-4 7.4 -4.4 6 L-5.6 1.6 Q-5.8 0 -4.2 0.2 L-1.6 1 L-1.6 -5 Q-1.6 -7 0 -7 Z"
            fill="#fff"
            stroke={INK}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </G>
      )}
      {face && (
        <G transform={`translate(${-r - 1} ${r - 3})`}>
          <Circle cx={0} cy={0} r={9} fill="#FFF8EA" stroke={OUTLINE} strokeWidth={1.2} />
          <HeadFace kind={face} name={faceName} size={17} />
        </G>
      )}
      {/* the head's pins, on the badge's lower edge (so they show whether the head or the General Manager's chip is on the rail) */}
      {rank > 0 && <RankPin x={-7} y={r + 4} rank={rank} />}
      {star && <StarPin x={9} y={r + 4} />}
    </G>
  );
});

/** A rank pin, 12 across (D459): a bronze, silver or gold disc with the level it marks, 25, 50 or 100. */
const RankPin = ({ x, y, rank }: { x: number; y: number; rank: number }) => {
  const level = String(HEAD_BARKS.rankLevels[rank - 1]);
  return (
    <G transform={`translate(${x} ${y})`}>
      <Circle cx={0} cy={0} r={6.4} fill={HEAD_BARKS.rankColors[rank - 1]} stroke={INK} strokeWidth={1.2} />
      <SvgText x={0} y={level.length > 2 ? 2.3 : 2.6} fontFamily={F.bold} fontSize={level.length > 2 ? 6.4 : 7.4} fill={INK} textAnchor="middle">
        {level}
      </SvgText>
    </G>
  );
};

/** The Head of the Week's gold star pin, 14 across, on a white disc so it reads over any wall art behind the badge (D459). */
const StarPin = ({ x, y }: { x: number; y: number }) => (
  <G transform={`translate(${x} ${y})`}>
    <Circle cx={0} cy={0} r={7.4} fill="#fff" stroke={INK} strokeWidth={1.2} />
    <Path
      d="M0 -5.6 L1.6 -1.8 L5.6 -1.5 L2.5 1.2 L3.4 5.2 L0 3 L-3.4 5.2 L-2.5 1.2 L-5.6 -1.5 L-1.6 -1.8 Z"
      fill="#FFC531"
      stroke={INK}
      strokeWidth={0.9}
      strokeLinejoin="round"
    />
  </G>
);

type Pt = [number, number];

/**
 * The "+$X" pops for this frame (`popModels` picks them). Each rides 40 above its carrier's head (`anchor`; the
 * register for a walk-in with nobody to hand it to), drifting up and fading over its last 0.2 s before it becomes
 * a coin (the coin itself flies in the screen overlay, `CoinLayer`). Nothing is mounted at opacity 0 (M38).
 */
export function DeparturePops({
  deps,
  left,
  anchor,
  register,
  keepOff = [],
  sceneW = ONE_SCREEN.width,
  x0 = 0,
}: {
  /** The drawing's left edge (the draw space of a wide frame starts left of 0). */ x0?: number;
  deps: readonly Departure[];
  left: (d: Departure) => number;
  anchor: (d: Departure) => Pt | null;
  register: Pt;
  /** The drawing's width (its frame's): the pops stay inside it. */ sceneW?: number;
  /** Rects a pop must be lifted clear of (none in the scene since D439: the sidewalk pills fade instead). */ keepOff?: readonly ScreenRect[];
}) {
  if (deps.length === 0) return null;
  // beside the carrier's head, away from the cashiers (D368), kept on screen (stations.ts `placePops`, shared with the pills that fade for a pop)
  const shown = placePops(deps, left, anchor, register, sceneW, keepOff, x0);
  return (
    <G>
      {shown.map(({ dep: d, text, w, x: px, y: py, rest }) => {
        const fade = rest < 0.2 ? Math.max(0, rest / 0.2) : 1;
        if (fade <= 0) return null;
        return (
          <G key={d.id} transform={`translate(${px} ${py})`} opacity={fade}>
            <Rect x={-w / 2} y={-POP_H} width={w} height={POP_H} rx={8} fill={POP_FILL} stroke="#fff" strokeWidth={1.4} />
            <SvgText x={0} y={-5} fontFamily={F.bold} fontSize={11} fill="#fff" textAnchor="middle">
              {text}
            </SvgText>
          </G>
        );
      })}
    </G>
  );
}

/**
 * Speech pill under a station's badge: a newly hired head's hello, or (tone "refusal") why a tap didn't start.
 * Clamped to the screen like the pops (C77); the tail points up at the badge.
 */
export const HireBubble = memo(function HireBubble({
  x,
  y,
  text,
  wall0,
  wall1,
  tone = 'hire',
  sceneW = ONE_SCREEN.width,
  x0 = 0,
}: {
  x0?: number;
  x: number;
  y: number;
  text: string;
  sceneW?: number;
  /** The side walls' inner edges (moments.ts `bubbleWalls`): the pill stays between them (D440). */ wall0: number;
  wall1: number;
  tone?: 'hire' | 'refusal';
}) {
  const w = bubbleWidth(text);
  const px = bubbleX(x, w, { x0: wall0, x1: wall1 }, sceneW, x0);
  const fill = tone === 'refusal' ? DISC : '#fff';
  return (
    <G transform={`translate(${px} ${y})`}>
      <Path d={`M${x - px - 4} -14 L${x - px} -20 L${x - px + 4} -14 Z`} fill={fill} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <Rect x={-w / 2} y={-14} width={w} height={18} rx={9} fill={fill} stroke={INK} strokeWidth={1.2} />
      <SvgText x={0} y={-1.5} fontFamily={F.bold} fontSize={10} fill={INK} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
});

/** The day-30 visitor's tag over their head (cameo.ts): the visit's time left, "6d 4h". */
export const CameoTag = memo(function CameoTag({ x0, x1, y0, y1, text }: { x0: number; x1: number; y0: number; y1: number; text: string }) {
  return (
    <G>
      <Rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={(y1 - y0) / 2} fill="#FFE08A" stroke={INK} strokeWidth={1.2} />
      <SvgText x={(x0 + x1) / 2} y={y1 - 3.4} fontFamily={F.bold} fontSize={10} fill={INK} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
});

/**
 * A visitor's line over their tag (cameo.ts `sayLines`: `text` holds one or two lines, split by "\n"). The pill sits above `y` (its bottom edge),
 * clamped inside the walls like every bubble (D440); the tail points down at `tail`, the head, `drop` long (D475: the pill rides above the cashiers' faces).
 */
export const CameoBubble = memo(function CameoBubble({
  tail,
  y,
  text,
  wall0,
  wall1,
  drop = 5,
  sceneW = ONE_SCREEN.width,
  x0 = 0,
}: {
  x0?: number;
  tail: number;
  y: number;
  text: string;
  wall0: number;
  wall1: number;
  drop?: number;
  sceneW?: number;
}) {
  const lines = text.split('\n');
  const w = Math.max(...lines.map(bubbleWidth));
  const h = sayHeight(lines);
  const px = bubbleX(tail, w, { x0: wall0, x1: wall1 }, sceneW, x0);
  return (
    <G transform={`translate(${px} ${y})`}>
      <Path d={`M${tail - px - 4} -1 L${tail - px} ${drop} L${tail - px + 4} -1 Z`} fill="#fff" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <Rect x={-w / 2} y={-h} width={w} height={h} rx={9} fill="#fff" stroke={INK} strokeWidth={1.2} />
      <Rect x={tail - px - 3} y={-2} width={6} height={2.4} fill="#fff" />
      {lines.map((l, i) => (
        <SvgText key={i} x={0} y={-h + 13 + i * 12} fontFamily={F.bold} fontSize={10} fill={INK} textAnchor="middle">
          {l}
        </SvgText>
      ))}
    </G>
  );
});

/**
 * The rush pill (D5): "Tap to rush!" on a General Manager shop that hasn't been tapped lately (cream, like a refusal), and
 * "RUSH ×n · +p%" while the player taps fast (tomato). Sits under the badge row, centred on `x` and clamped to the screen,
 * where a head's hello would be; it never touches the sign above or the badges. Memoised on primitives: it only re-renders
 * when the text or the kind changes.
 */
export const RushPill = memo(function RushPill({
  x,
  y,
  kind,
  text,
  pulse = 0,
  sceneW = ONE_SCREEN.width,
  x0 = 0,
}: {
  x0?: number;
  x: number;
  y: number;
  kind: 'hint' | 'combo';
  text: string;
  pulse?: number;
  sceneW?: number;
}) {
  const w = rushPillWidth(text);
  const px = Math.min(sceneW - 4 - w / 2, Math.max(x0 + 4 + w / 2, x));
  const combo = kind === 'combo';
  // D406: the hint breathes 1.0 → 1.08 while it shows (`pulse` is 0..1 in fifths, from the scene's pose clock)
  const s = combo ? 1 : 1 + 0.08 * pulse;
  return (
    <G transform={`translate(${px} ${y}) scale(${s})`}>
      <Rect x={-w / 2} y={-14} width={w} height={18} rx={9} fill={combo ? TOMATO : DISC} stroke={combo ? '#fff' : INK} strokeWidth={combo ? 1.4 : 1.2} />
      <SvgText x={0} y={-1.5} fontFamily={F.bold} fontSize={10} fill={combo ? '#fff' : INK} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
});

/** The rush pill's width: its text plus padding, never wider than 120 (D406) so it can sit under the oven chip without crossing the menu. */
export const rushPillWidth = (text: string) => Math.min(120, Math.max(70, text.length * 6.2 + 18));

/**
 * The milestone's confetti burst (D415), centred on its own origin: fourteen pieces tossed up and out in the neighbourhood's colour, `step` the confetti step (ladder.ts `confettiStep`,
 * -1: none). The set flourish (set-flourish.ts) bursts the same pieces from the shop's sign.
 */
export const Confetti = memo(function Confetti({ step, color }: { step: number; color: string }) {
  if (step < 0) return null;
  const fills = confettiFills(color);
  return (
    <G opacity={CONFETTI_OPACITY[step]}>
      {CONFETTI.map((c, i) => (
        <Rect
          key={i}
          x={-c.w / 2}
          y={-c.h / 2}
          width={c.w}
          height={c.h}
          rx={0.8}
          fill={fills[c.tone]}
          stroke={INK}
          strokeWidth={0.5}
          transform={CONFETTI_FRAMES[step][i]}
        />
      ))}
    </G>
  );
});

/** The set crest (set flourish, D585): a gold rosette with a star and two ribbon tails, centred on its own origin, CREST_R across; it pops over the sign's corner while the confetti flies. */
export const SetCrest = memo(function SetCrest({ scale, opacity }: { scale: number; opacity: number }) {
  const r = CREST_R;
  return (
    <G transform={`scale(${scale})`} opacity={opacity}>
      <Path d={`M-8 ${r - 4} L-11 ${r + 10} L-5 ${r + 6} L-2 ${r + 11} L0 ${r - 2} Z`} fill="#D9443A" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Path d={`M8 ${r - 4} L11 ${r + 10} L5 ${r + 6} L2 ${r + 11} L0 ${r - 2} Z`} fill="#B23A30" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Circle cx={0} cy={1.2} r={r} fill="rgba(59,31,20,0.28)" />
      <Circle cx={0} cy={0} r={r} fill="#FFC531" stroke={INK} strokeWidth={1.6} />
      <Circle cx={0} cy={0} r={r - 3.4} fill="#FFD866" stroke="#E09B00" strokeWidth={1.1} />
      <G transform={`scale(${r / 14})`}>
        <Path
          d="M0 -7.2 L2.1 -2.3 L7.4 -2 L3.3 1.4 L4.6 6.6 L0 3.8 L-4.6 6.6 L-3.3 1.4 L-7.4 -2 L-2.1 -2.3 Z"
          fill="#fff"
          stroke={INK}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <Path d="M-8 -7 A11 11 0 0 1 -2 -10.5" stroke="#fff" strokeWidth={1.6} opacity={0.7} fill="none" strokeLinecap="round" />
      </G>
    </G>
  );
});

/**
 * The milestone moment (D415): a gold badge 72 pt across, centred over the station that reached Lv 25 / 50 / 100, with
 * its level in big type and the speed-up it bought underneath. The confetti is drawn FIRST, so it bursts out from behind
 * the disc and never covers the text (it used to land on its own "Lv 25"). `step` is the confetti step (−1: none),
 * `scale` / `opacity` come from moments.ts (quantised, so the memo holds), `color` is the neighbourhood's.
 */
export const MilestoneBadge = memo(function MilestoneBadge({
  x,
  y,
  level,
  label,
  sub,
  scale,
  opacity,
  step,
  color,
}: {
  x: number;
  y: number;
  level: string;
  label: string;
  sub: string | null;
  scale: number;
  opacity: number;
  step: number;
  color: string;
}) {
  const subW = Math.min(48, Math.max(34, (sub?.length ?? 0) * 6.4 + 8));
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <Confetti step={step} color={color} />
      <G transform={`scale(${scale})`} opacity={opacity}>
        <Circle cx={0} cy={2} r={MILE_R} fill="rgba(59,31,20,0.28)" />
        <Circle cx={0} cy={0} r={MILE_R} fill="#FFC531" stroke={INK} strokeWidth={2.2} />
        <Circle cx={0} cy={0} r={MILE_R - 5} fill="#FFD866" stroke="#E09B00" strokeWidth={1.6} />
        <Path d="M-22 -14 A26 26 0 0 1 -4 -27" stroke="#fff" strokeWidth={2.4} opacity={0.6} fill="none" strokeLinecap="round" />
        <SvgText x={0} y={-15} fontFamily={F.bold} fontSize={8.5} fill="#8A5A00" textAnchor="middle">
          {label}
        </SvgText>
        <SvgText x={0} y={sub ? 7 : 10} fontFamily={F.bold} fontSize={mileLevelSize(level)} fill={INK} textAnchor="middle">
          {level}
        </SvgText>
        {sub ? (
          <G>
            <Rect x={-subW / 2} y={12} width={subW} height={14} rx={7} fill={POP_FILL} stroke="#fff" strokeWidth={1.2} />
            <SvgText x={0} y={22.5} fontFamily={F.bold} fontSize={10} fill="#fff" textAnchor="middle">
              {sub}
            </SvgText>
          </G>
        ) : null}
      </G>
    </G>
  );
});

/** D522: the oven's plaque while the tutorial looks at the ovens: a brass band with its level over a green "+N%" pill (oven-gain.ts). Centred on (x, y). */
export const OvenGainTag = memo(function OvenGainTag({ x, y, level, pct }: { x: number; y: number; level: number; pct: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Rect x={-GAIN_W / 2} y={-GAIN_BAND_H} width={GAIN_W} height={GAIN_BAND_H} rx={4} fill="#D9A441" stroke={INK} strokeWidth={1.2} />
      <SvgText x={0} y={-GAIN_BAND_H / 2 + 4} fontFamily={F.bold} fontSize={11} fill={INK} textAnchor="middle">
        {`Lv ${level}`}
      </SvgText>
      <Rect x={-GAIN_W / 2} y={1} width={GAIN_W} height={GAIN_PILL_H} rx={GAIN_PILL_H / 2} fill="#2E8B3E" stroke="#fff" strokeWidth={1.4} />
      <SvgText x={0} y={GAIN_PILL_H / 2 + 5} fontFamily={F.bold} fontSize={11} fill="#fff" textAnchor="middle">
        {`+${pct}%`}
      </SvgText>
    </G>
  );
});
