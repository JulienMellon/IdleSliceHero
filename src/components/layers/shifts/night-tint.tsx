// Industrial's scene tint (SCENE_OVERLAYS slot): the night shift washes the sky and the skyline deep blue (the pizzeria stays in its own colours, warm
// as if lit, D484), hangs a moon and a gold "×2" by the sign (it pays double); the swing shift is a faint amber. Decoration only: it takes no touches. Selects the shift id, so it repaints once a shift.
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { shiftView } from '../../../engine/features/layers/shifts';
import { useGame } from '../../../store/game-store';
import { builtHood } from '../city-layers';
import { C, F } from '../../../theme';
import { drawShift, FRONT_TOP, INK, P, sceneFit } from '../../scene/projection';
import { useShopFrame } from '../../scene/use-frame';
import { cityOf } from '../../../content/cities';
import { shopLayout } from '../../scene/shop-layout';
import { toWindow } from '../layer-geometry';
import type { SceneSlotProps } from '../../slots';
import { featherOpacity, MOON, nightFeather, nightShape, payTag, shiftTint, WARM } from './shift-model';

/** The pizzeria's roof edge in scene units (the pitched roof's peak sits above the fascia's top). */
const ROOF_Y = P(0, 0, FRONT_TOP)[1] - 62;

/** Where the ×2 badge hangs, in the one-screen scene's units (a wider frame moves it by `drawShift`, the sign stands at the frame's centre): right of the sign's plate. */
const BADGE = { x: 312, y: 139, size: 34 } as const;

export const NightTint = memo(function NightTint({ shopId, width, height }: SceneSlotProps) {
  const frame = useShopFrame(shopId);
  const key = useGame((s) => {
    if (shopId !== builtHood(s.game, 'shifts')) return '';
    const v = shiftView(s.game);
    // the room in the frame's own space, mirrored when the shop's plan is: the tint is laid over the whole scene
    const lay = shopLayout(shopId, s.game.shops[shopId], cityOf(s.game)).room;
    return `${v.shift}|${v.valueMult}|${lay.L}|${lay.R}`;
  });
  const [shift, value, L, R] = key.split('|');
  const nL = Number(L);
  const nR = Number(R);
  // M70: the shape and its feathered layers change only when the room or the frame does, not on every render of a tint that repaints once a shift
  const { shape, layers } = useMemo(() => {
    if (!(nR > nL)) return { shape: null, layers: [] as string[] }; // no key (not this hood's tint): L and R are NaN
    const sh = nightShape({ L: nL, R: nR }, frame.width, P(0, 0)[1], ROOF_Y);
    return { shape: sh, layers: nightFeather(sh) };
  }, [nL, nR, frame.width]);
  if (!key || !shape || !(width > 0)) return null;
  const tint = shiftTint(shift);
  if (!tint) return null;
  const f = sceneFit(width, height, frame);
  const night = shift === 'night';
  const tag = payTag(Number(value));
  const at = toWindow(f, BADGE.x + drawShift(frame), BADGE.y);
  return (
    <View testID="shift-tint" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={height} style={StyleSheet.absoluteFill}>
        <G transform={`translate(${f.ox} ${f.oy}) scale(${f.s})`}>
          {/* the sky and the skyline: the tint, with the pizzeria's box cut out; the cut-out's top and sides fade in over 12 units (D518) */}
          {layers.map((d, i) => (
            <Path key={i} d={d} fillRule="evenodd" fill={tint.color} opacity={featherOpacity(tint.opacity)} />
          ))}
          {night && (
            <G>
              <Rect
                x={shape.house.x0}
                y={shape.house.y0}
                width={shape.house.x1 - shape.house.x0}
                height={shape.house.y1 - shape.house.y0}
                fill={WARM.color}
                opacity={WARM.opacity}
              />
              <Circle cx={MOON.cx} cy={MOON.cy} r={MOON.r} fill="#FFF6D6" stroke={INK} strokeWidth={1.2} />
              <Circle cx={MOON.cx + MOON.bite.dx} cy={MOON.cy + MOON.bite.dy} r={MOON.bite.r} fill="#2B3F73" />
            </G>
          )}
        </G>
      </Svg>
      {tag && night ? (
        <View testID="shift-x2" style={[styles.badge, { left: at.left - BADGE.size / 2, top: at.top - BADGE.size / 2 }]}>
          <Text style={styles.badgeText} maxFontSizeMultiplier={1.1}>
            {tag}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    width: BADGE.size,
    height: BADGE.size,
    borderRadius: BADGE.size / 2,
    backgroundColor: C.cheese,
    borderWidth: 2,
    borderColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: F.bold, fontSize: 14, lineHeight: 17, color: C.ink },
});
