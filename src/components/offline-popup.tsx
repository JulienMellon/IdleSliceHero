// The welcome-back gift (v5.14): Nonna's night oven opens on what the shops earned while the player was away.
import { memo, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { GIFT } from '../content/hooks';
import { money } from '../engine/format';
import { useGame } from '../store/game-store';
import { C, F } from '../theme';
import { BuyButton, haptic } from './buy-button';
import { MoonIcon, OVEN_INK, popup } from './night-oven-sheet';
import { AdButton } from './monetization/ad-button';
import { offlineOffer } from './monetization/ad-model';
import { countUpValue, offlineGiftView, type GiftSummary } from './offline-model';
import { emitCoin, emitPayout } from './pulse-bus';
import { useMotion } from './scene/clock';
import { TAP } from './tap-targets';

const native = Platform.OS !== 'web';

/** The oven's drawing: a brick dome with a chimney, in a 160 × 150 box whose viewBox starts 22 pt above the chimney for the smoke. */
const OVEN_VB = { w: 160, h: 150, top: -22 } as const;
/** The oven's mouth and its door (pt, in the drawing's own coordinates). The door is hinged on its left edge. */
const DOOR = { x: 46, y: 62, w: 68, h: 50 } as const;
const ARCH = (w: number, h: number) => `M0 ${h} V${h * 0.4} Q0 0 ${w / 2} 0 Q${w} 0 ${w} ${h * 0.4} V${h} Z`;
const MOUTH_C = { x: DOOR.x + DOOR.w / 2, y: DOOR.y + DOOR.h * 0.55 } as const;
const RAYS = Array.from({ length: 9 }, (_, i) => (-170 + i * 20) * (Math.PI / 180));

/**
 * Nonna's brick dome oven. `glow` is the fill in 5% steps (0..20): the heat halo behind the dome, the mouth's fire and the smoke
 * all grow with it. `open` adds the rays and the stacked pizza boxes. Primitive props: it repaints only on a step or when opened.
 */
const OvenArt = memo(function OvenArt({ glow, open }: { glow: number; open: boolean }) {
  const k = open ? 1 : glow / 20;
  const puffs = open ? 3 : Math.round(k * 3);
  return (
    <Svg
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      width={OVEN_VB.w}
      height={OVEN_VB.h}
      viewBox={`0 ${OVEN_VB.top} ${OVEN_VB.w} ${OVEN_VB.h}`}
      style={styles.ovenArt}
    >
      <Defs>
        <RadialGradient id="ovenHeat" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFB23E" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FF7A1A" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* heat halo, behind everything: bigger and brighter as the oven fills */}
      <Circle cx={MOUTH_C.x} cy={MOUTH_C.y} r={46 + 34 * k} fill="url(#ovenHeat)" opacity={0.3 + 0.7 * k} />
      {open
        ? RAYS.map((a, i) => (
            <Path
              key={i}
              d={`M${MOUTH_C.x + Math.cos(a) * 52} ${MOUTH_C.y + Math.sin(a) * 52} L${MOUTH_C.x + Math.cos(a) * 78} ${MOUTH_C.y + Math.sin(a) * 78}`}
              stroke="#F6C343"
              strokeWidth={4}
              strokeLinecap="round"
            />
          ))
        : null}
      {/* smoke from the chimney: more puffs as it fills */}
      {puffs >= 1 ? <Circle cx={106} cy={-5} r={5} fill="#E9E1D8" opacity={0.85} /> : null}
      {puffs >= 2 ? <Circle cx={111} cy={-13} r={6.5} fill="#E9E1D8" opacity={0.7} /> : null}
      {puffs >= 3 ? <Circle cx={105} cy={-21} r={7.5} fill="#E9E1D8" opacity={0.55} /> : null}
      <Rect x={96} y={2} width={20} height={28} rx={3} fill="#9C4A33" stroke={OVEN_INK} strokeWidth={3} />
      <Path d="M14 122 V76 Q14 20 80 20 Q146 20 146 76 V122 Z" fill="#C8553D" stroke={OVEN_INK} strokeWidth={4} strokeLinejoin="round" />
      <Path
        d="M30 50 Q40 40 52 36 M64 28 H96 M24 70 H38 M118 56 H134 M128 82 H140 M22 100 H34 M122 104 H138 M58 48 H72 M100 44 H112"
        stroke="#A8412C"
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={6} y={114} width={148} height={14} rx={5} fill="#8F5B3E" stroke={OVEN_INK} strokeWidth={3} />
      <G transform={`translate(${DOOR.x} ${DOOR.y})`}>
        {/* D454: the heat in front of the dome, as a ring round the door's arch: the half outside the arch shows over the bricks */}
        <Path d={ARCH(DOOR.w, DOOR.h)} fill="none" stroke="#FFB23E" strokeWidth={14} strokeLinejoin="round" opacity={0.2 + 0.55 * k} />
        <Path d={ARCH(DOOR.w, DOOR.h)} fill="none" stroke="#FFE08A" strokeWidth={7} strokeLinejoin="round" opacity={0.25 + 0.65 * k} />
        <Path d={ARCH(DOOR.w, DOOR.h)} fill="#3A1D12" stroke={OVEN_INK} strokeWidth={3} />
        <Path d={ARCH(DOOR.w, DOOR.h)} fill="#FF8A1F" opacity={0.15 + 0.85 * k} />
        <Path d={ARCH(DOOR.w, DOOR.h)} fill="#FFD36B" opacity={0.7 * k * k} />
        {open ? (
          <G>
            <Rect x={14} y={36} width={40} height={11} rx={2} fill="#E2B56B" stroke={OVEN_INK} strokeWidth={2} />
            <Rect x={17} y={25} width={34} height={11} rx={2} fill="#EBC27B" stroke={OVEN_INK} strokeWidth={2} />
            <Rect x={20} y={14} width={28} height={11} rx={2} fill="#F3CE8B" stroke={OVEN_INK} strokeWidth={2} />
            <Path d="M24 19.5 H44 M21 30.5 H47 M18 41.5 H50" stroke="#C63B2B" strokeWidth={2} strokeLinecap="round" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
});

/** The door itself: a closed arch with a window that glows with the fill. */
const OvenDoor = memo(function OvenDoor({ glow }: { glow: number }) {
  const k = glow / 20;
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={DOOR.w} height={DOOR.h} viewBox={`0 0 ${DOOR.w} ${DOOR.h}`}>
      <Path d={ARCH(DOOR.w, DOOR.h)} fill="#6B4331" stroke={OVEN_INK} strokeWidth={3} />
      <Circle cx={DOOR.w / 2} cy={26} r={13} fill="#3A1D12" stroke={OVEN_INK} strokeWidth={3} />
      <Circle cx={DOOR.w / 2} cy={26} r={10.5} fill="#FF8A1F" opacity={0.15 + 0.85 * k} />
      <Circle cx={DOOR.w / 2} cy={26} r={6.5} fill="#FFD36B" opacity={0.8 * k * k} />
      <Rect x={DOOR.w - 15} y={28} width={6} height={16} rx={3} fill="#F6C343" stroke={OVEN_INK} strokeWidth={2} />
    </Svg>
  );
});

/** The welcome-back gift's 2× ad gave its benefit: the held-back total is doubled (store `doubleOffline`). */
const doubleOffline = (): void => void useGame.getState().doubleOffline();

/** The gift card starts this far under the status bar: the safe inset (never under GIFT_TOP_MIN, the Dynamic Island's 54 pt, so 0-inset web keeps 64) plus a gap. */
const GIFT_TOP_MIN = 54;
const GIFT_TOP_GAP = 10;
export const giftTop = (insetTop: number): number => Math.max(insetTop, GIFT_TOP_MIN) + GIFT_TOP_GAP;

/**
 * The return popup is a gift, not a receipt (D424, D425, D447): Nonna's night oven stands with its door shut, its heat glowing and
 * its chimney smoking in proportion to how full it got (a full one shakes). The news line is on show before the door opens.
 * "Open the oven" swings the door, shows rays and stacked pizza boxes, counts the total up over GIFT.countUpMs and sends
 * GIFT.coins coins to the cash counter; the shop rows then fade in, and a second tap (or GIFT.autoCloseMs later) closes it. The
 * button keeps testID `collect-offline` in both states. A full oven offers the bigger one (`onUpgrade` opens the night-oven sheet).
 * The maths lives in offline-model.ts.
 */
export function OfflinePopup({
  summary,
  nightOven,
  onCollect,
  onUpgrade,
}: {
  /** `boost`: what a timed boost multiplied the window by; `doubled`: the 2× ad (or Nonna's Plus) has been taken (v5.17, store/ad-model.ts). */ summary: GiftSummary & {
    boost?: number;
    doubled?: boolean;
  };
  nightOven: number;
  onCollect: () => void;
  onUpgrade?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const view = useMemo(() => offlineGiftView(summary, nightOven), [summary, nightOven]);
  const [pop] = useState(() => new Animated.Value(0.7));
  const [door] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const [opened, setOpened] = useState(false);
  const [shown, setShown] = useState(0);
  const ovenRef = useRef<ComponentRef<typeof View>>(null);
  const timers = useRef<{ tick: ReturnType<typeof setInterval> | null; close: ReturnType<typeof setTimeout> | null; closed: boolean }>({
    tick: null,
    close: null,
    closed: false,
  });
  const { loops, slide } = useMotion();
  // read once, when the popup opens: a setting that changes while it is up must not restart its count-up
  const [springs] = useState(() => slide);
  useEffect(() => {
    // Reduce Motion: the popup is simply there
    if (springs) Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: native }).start();
    else pop.setValue(1);
    const t = timers.current;
    return () => {
      if (t.tick) clearInterval(t.tick);
      if (t.close) clearTimeout(t.close);
    };
  }, [pop, springs]);
  // a full oven rattles until it is opened
  const rattle = view.full && !opened && loops;
  useEffect(() => {
    if (!rattle) {
      shake.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(500),
        ...[1, -1, 0.8, -0.8, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 70, useNativeDriver: native })),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [rattle, shake]);
  const close = () => {
    const t = timers.current;
    if (t.closed) return;
    t.closed = true;
    if (t.tick) clearInterval(t.tick);
    if (t.close) clearTimeout(t.close);
    onCollect();
  };
  const open = () => {
    setOpened(true);
    haptic('success');
    Animated.timing(door, { toValue: 1, duration: GIFT.doorMs, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    // coins from the oven to the cash counter, and the cash text's kick
    ovenRef.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => {
      // from the oven's mouth, fanned out a little, so the burst reads as coming out of the door
      const mx = x + MOUTH_C.x * (w / OVEN_VB.w);
      const my = y + (MOUTH_C.y - OVEN_VB.top) * (h / OVEN_VB.h);
      for (let i = 0; i < GIFT.coins; i++) emitCoin({ x: mx + (i - (GIFT.coins - 1) / 2) * 5, y: my - (i % 3) * 6, ms: 420 + i * 60 });
      emitPayout();
    });
    const t0 = Date.now();
    const t = timers.current;
    t.tick = setInterval(() => {
      const elapsed = Date.now() - t0;
      setShown(countUpValue(view.total, elapsed, GIFT.countUpMs));
      if (elapsed < GIFT.countUpMs) return;
      if (t.tick) clearInterval(t.tick);
      t.tick = null;
      Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: native }).start();
      t.close = setTimeout(close, GIFT.autoCloseMs);
    }, 33);
  };
  const upgrade = () => {
    close();
    onUpgrade?.();
  };
  const doorScale = door.interpolate({ inputRange: [0, 1], outputRange: [1, 0.12] });
  const doorShift = door.interpolate({ inputRange: [0, 1], outputRange: [0, -DOOR.w * 0.44] });
  const tilt = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] });
  return (
    <View style={[popup.overlay, styles.giftOverlay, { paddingTop: giftTop(insets.top) }]}>
      <Animated.View style={[popup.modal, { transform: [{ scale: pop }] }]}>
        <Text style={styles.modalHead}>{view.title}</Text>
        <Animated.View style={{ transform: [{ rotate: tilt }] }}>
          <View ref={ovenRef} style={styles.ovenBox} testID="offline-oven" accessibilityLabel={`Nonna's night oven, ${view.fillText}`}>
            <OvenArt glow={view.step} open={opened} />
            <Animated.View pointerEvents="none" style={[styles.ovenDoor, { transform: [{ translateX: doorShift }, { scaleX: doorScale }] }]}>
              <OvenDoor glow={view.step} />
            </Animated.View>
          </View>
        </Animated.View>
        <View style={styles.meter}>
          <View style={[styles.meterFill, { width: `${view.step * 5}%` }]} />
        </View>
        <Text style={styles.meterText} testID="offline-fill">
          {view.fillText}
        </Text>
        {view.fullLine ? <Text style={styles.giftLine}>{view.fullLine}</Text> : null}
        {view.upgradeLine ? (
          onUpgrade ? (
            <Pressable testID="gift-upgrade" onPress={upgrade} style={styles.upgradeBtn} accessibilityRole="button">
              <MoonIcon size={18} />
              <Text style={styles.upgradeText}>{view.upgradeLine}</Text>
            </Pressable>
          ) : (
            <Text style={styles.giftLine}>{view.upgradeLine}</Text>
          )
        ) : null}
        <Text style={[styles.giftLine, { fontFamily: F.regular, color: C.inkSoft }]} testID="offline-news">
          {view.news}
        </Text>
        {/* no reserved blank slot before the door opens (it left a 70 pt hole): the card is anchored near the top and grows downward */}
        {opened ? (
          <Text style={styles.modalCash} testID="offline-total">
            +{money(shown)}
          </Text>
        ) : null}
        {opened ? (
          <Animated.View style={{ alignSelf: 'stretch', gap: 2, opacity: fade }}>
            {view.rows.map((b) => (
              <View key={b.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={popup.small}>
                  {b.name}
                  {b.note}
                </Text>
                <Text style={[popup.small, { color: C.basilDark, fontFamily: F.semi }]}>+{money(b.earned)}</Text>
              </View>
            ))}
          </Animated.View>
        ) : null}
        {/* v5.17 (U3): 2× the whole total, before the door opens so the count-up lands on it; it replaces a timed boost, never stacks */}
        {!opened && offlineOffer(summary.boost, summary.doubled) && (
          <AdButton placement="offline_2x" label="2× earnings" plusLabel="2× earnings · Nonna’s Plus" testID="offline-double" onBenefit={doubleOffline} />
        )}
        {summary.doubled ? (
          <Text style={[styles.giftLine, { fontFamily: F.bold, color: C.basilDark }]} testID="offline-doubled">
            Doubled! 2× earnings
          </Text>
        ) : null}
        <View style={{ alignSelf: 'stretch' }}>
          <BuyButton
            label={opened ? 'Collect' : 'Open the oven'}
            enabled
            onPress={() => {
              if (opened) close();
              else open();
              return true;
            }}
            testID="collect-offline"
            noBurst
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalHead: { fontFamily: F.bold, fontSize: 24, color: C.ink },
  ovenBox: { width: OVEN_VB.w, height: OVEN_VB.h },
  ovenArt: { position: 'absolute', left: 0, top: 0 },
  ovenDoor: { position: 'absolute', left: DOOR.x, top: DOOR.y - OVEN_VB.top, width: DOOR.w, height: DOOR.h },
  meter: { alignSelf: 'stretch', height: 16, borderRadius: 8, backgroundColor: '#F1E4D3', borderWidth: 2, borderColor: C.ink, overflow: 'hidden' },
  meterFill: { height: '100%', backgroundColor: '#FF9A2E' },
  meterText: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  giftLine: { fontFamily: F.semi, fontSize: 14, color: C.ink, textAlign: 'center' },
  giftOverlay: { justifyContent: 'flex-start' },
  upgradeBtn: {
    alignSelf: 'stretch',
    minHeight: TAP.min,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: C.ink,
    backgroundColor: C.cheese,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  upgradeText: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  modalCash: { fontFamily: F.bold, fontSize: 40, color: C.basilDark, marginBottom: 6 },
});
