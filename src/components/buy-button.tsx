// The game's purchase button (a 3D "candy" button) and the haptic tap every screen shares.
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { C, F } from '../theme';
import { buyLabelText } from './a11y-labels';
import { MIN_FONT } from './endgame/fit-model';
import { CoinIcon, SliceIcon, StarIcon } from './icons';
import { useMotion } from './scene/clock';
import { buttonOutline, type ButtonTone } from './sidewalk-model';
import { BUTTON_H, BUY_FACE, COMPACT_FONT_MAX_SCALE } from './tap-targets';

const native = Platform.OS !== 'web';

/** The Expand buy's amber (D407): a shop-wide purchase that must not read as a station buy. */
export const EXPAND_AMBER = '#F2A51A';

export function haptic(kind: 'light' | 'success' | 'error' = 'light') {
  if (!native) return;
  const p =
    kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === 'error'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  void p.catch(() => {});
}

const BURST = ['star', 'coin', 'slice', 'star', 'coin', 'slice'] as const;

/**
 * The game's purchase button (a 3D "candy" button). `onPress` returns true on a successful purchase (burst) or false
 * (shake). `tone`: `normal` is green when affordable and grey when not; `neutral` is white (de-emphasised, e.g. before
 * a shop has a manager); `nogain` is a buy that adds nothing right now, drawn flat and muted (no strike-through: a struck price read as
 * "unaffordable" or "discounted", D359), so green always means "this adds income" (D313). `nogain` is a style of the same element tree, so a station
 * flipping to it right after a purchase keeps its burst (C56). `expand` is the amber Expand buy (D407). `compact` is the 44 pt sidewalk button: `icon` + `sub`
 * above the price, and `foot` (or the "need" line) under it.
 */
export function BuyButton({
  label,
  sub,
  enabled,
  onPress,
  testID,
  compact,
  icon,
  tone = 'normal',
  need = null,
  foot = null,
  noBurst = false,
  labelSize,
  subSize,
  footSize,
  name,
}: {
  /** What it buys, for a screen reader ("Prep"): the label alone is a price. */ name?: string;
  /** G102: font sizes from the fit arithmetic (endgame/fit-model.ts): the web build can't shrink text to fit, so a long price would clip. */ labelSize?: number;
  subSize?: number;
  footSize?: number;
  /** D454: no confetti over the label (the offline popup's Collect: a star cut its "C"). */ noBurst?: boolean;
  label: string;
  sub?: string;
  enabled: boolean;
  onPress: () => boolean | void;
  testID?: string;
  compact?: boolean;
  icon?: React.ReactNode;
  tone?: ButtonTone;
  need?: string | null;
  /** A line under the price that shows whether or not the button is affordable (compact only). */ foot?: string | null;
}) {
  const nogain = tone === 'nogain';
  const amber = tone === 'expand' && enabled;
  const footText = foot ?? (!enabled ? need : null);
  const needLine = !!footText;
  const outerBg = nogain ? '#CFC3B2' : !enabled ? '#C9BCAD' : amber ? '#B9780B' : C.basilDark;
  const innerBg = nogain ? '#EFE6D8' : !enabled ? '#E2D9CE' : amber ? EXPAND_AMBER : tone === 'neutral' ? '#FFFFFF' : C.basil;
  // a greyed-out button still reads at ~4:1 (was #8A7B6E, ~2:1: D310)
  const labelColor = nogain ? '#8A7B6C' : !enabled ? '#665A4F' : amber || tone === 'neutral' ? C.ink : '#fff';
  // D419: a buy you can make has a 2 pt crust-brown outline in every neighbourhood
  const innerBorder = nogain ? styles.noGainInner : buttonOutline(enabled, tone);
  // lazily created once, not a throwaway Animated.Value on every render (M29)
  const [burst] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const [bursting, setBursting] = useState(false);
  // Reduce Motion: a refused buy still buzzes (haptic) and a bought one still clicks, but the button doesn't shake and no confetti flies
  const motion = useMotion();
  const press = () => {
    const ok = onPress();
    if (ok === false) {
      haptic('error');
      if (!motion.shake) return;
      shake.setValue(0);
      Animated.sequence([-6, 6, -4, 4, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 45, useNativeDriver: native }))).start();
      return;
    }
    haptic(ok ? 'success' : 'light');
    if (ok && !noBurst && motion.burst) {
      setBursting(true);
      burst.setValue(0);
      Animated.timing(burst, { toValue: 1, duration: 650, easing: Easing.out(Easing.quad), useNativeDriver: native }).start(() => setBursting(false));
    }
  };
  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={buyLabelText(name, label, sub, footText)}
        accessibilityState={{ disabled: !enabled }}
        onPress={press}
        style={({ pressed }) => [
          styles.buyOuter,
          compact && styles.buyOuterCompact,
          { backgroundColor: outerBg },
          pressed && { transform: [{ translateY: 3 }] },
        ]}
      >
        <View style={[styles.buyInner, compact && styles.buyInnerCompact, { backgroundColor: innerBg }, innerBorder]}>
          {sub && (compact || !nogain) ? (
            compact ? (
              <View style={styles.buySubRow}>
                {icon}
                <Text
                  style={[styles.buySubCompact, needLine && styles.buySubTight, subSize ? { fontSize: subSize } : null, { color: labelColor }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={COMPACT_FONT_MAX_SCALE}
                >
                  {sub}
                </Text>
              </View>
            ) : (
              <Text style={styles.buySub}>{sub}</Text>
            )
          ) : null}
          <Text
            style={[
              styles.buyLabel,
              compact && styles.buyLabelCompact,
              compact && needLine && styles.buyLabelTight,
              labelSize ? { fontSize: labelSize } : null,
              { color: labelColor },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={compact ? Math.min(1, MIN_FONT / (labelSize ?? 15)) : undefined}
            maxFontSizeMultiplier={compact ? COMPACT_FONT_MAX_SCALE : undefined}
          >
            {label}
          </Text>
          {/* D402: what is still missing, under the muted price (compact only; the line heights tighten to keep the 44 pt button) */}
          {compact && needLine ? (
            <Text
              style={[styles.buyNeed, footSize ? { fontSize: footSize } : null, { color: labelColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={COMPACT_FONT_MAX_SCALE}
            >
              {footText}
            </Text>
          ) : null}
          {/* a no-gain button explains itself under the price */}
          {sub && !compact && nogain ? <Text style={[styles.buySub, { color: '#8A7B6C', letterSpacing: 0.3 }]}>{sub}</Text> : null}
        </View>
      </Pressable>
      {/* no burst on the small sidewalk buttons: it showed through the buttons beside them (D357) */}
      {bursting &&
        !compact &&
        BURST.map((e, i) => {
          const a = (i / BURST.length) * Math.PI * 2;
          return (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.burst,
                {
                  opacity: burst.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                  transform: [
                    { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * 46] }) },
                    { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * 34 - 14] }) },
                    { scale: burst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.2, 0.9] }) },
                  ],
                },
              ]}
            >
              {e === 'star' ? <StarIcon size={18} /> : e === 'coin' ? <CoinIcon size={18} /> : <SliceIcon size={18} />}
            </Animated.View>
          );
        })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // U5: a button is never shorter than 44 pt (the full-size ones were 39); the face grows to fill it
  buyOuter: { borderRadius: 14, paddingBottom: 4, minWidth: 88, minHeight: BUTTON_H },
  buyInner: {
    flexGrow: 1,
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: BUY_FACE.padX,
    alignItems: 'center',
    borderWidth: BUY_FACE.border,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  buyLabel: { fontFamily: F.bold, color: '#fff', fontSize: 17 },
  // compact: a fixed 44 pt (outer, including its 4 pt lip), so nothing depends on flex-grow against a min height (C46)
  buyOuterCompact: { minWidth: 0, alignSelf: 'stretch', height: BUTTON_H },
  buySubRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  buySubCompact: { fontFamily: F.semi, fontSize: 10, letterSpacing: 0.1, flexShrink: 1 },
  buyLabelCompact: { fontSize: 15 },
  // with a need line the three lines share the 36 pt inside the button: 10 + 15 + 10 (U5: no text under 10 pt)
  buySubTight: { lineHeight: 10 },
  buyLabelTight: { lineHeight: 15 },
  // D551: the capacity line sits 2 pt higher, clear of the button lip
  buyNeed: { fontFamily: F.semi, fontSize: MIN_FONT, lineHeight: 10, opacity: 0.85, marginTop: -2 },
  noGainInner: { backgroundColor: '#EFE6D8', borderColor: '#CFC3B2' },
  buyInnerCompact: { flex: 1, justifyContent: 'center', paddingVertical: 0, paddingHorizontal: 1 },
  buySub: { fontFamily: F.semi, color: 'rgba(255,255,255,0.85)', fontSize: 10, letterSpacing: 1 },
  burst: { position: 'absolute', alignSelf: 'center', top: 8 },
});
