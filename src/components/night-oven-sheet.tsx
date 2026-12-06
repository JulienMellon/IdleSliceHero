// Nonna's night oven: its moon icon, the info sheet (opened from the HUD chip or the welcome-back gift), and the popup styles the gift shares.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { money } from '../engine/format';
import type { NightOvenView } from '../engine/night-oven';
import { C, F } from '../theme';
import { BuyButton } from './buy-button';
import { Portrait } from './portrait/index';
import { SHEET_MAX_W, TAP } from './tap-targets';

export const OVEN_INK = '#3B1F14';

/** A crescent moon (SVG, so it draws the same everywhere; the emoji did not). */
export function MoonIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={size} height={size} viewBox="0 0 24 24">
      <Path d="M16.5 3.2A9 9 0 1 0 20.8 15.5 7.2 7.2 0 0 1 16.5 3.2Z" fill="#F6C343" stroke={OVEN_INK} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

/** Nonna's night oven, explained: what the away meter is, the tiers, and the next one's price or lock reason (opened from the HUD chip or the gift). */
export function NightOvenSheet({ view, onBuy, onClose }: { view: NightOvenView; onBuy: () => boolean; onClose: () => void }) {
  const next = view.next;
  return (
    <View style={popup.overlay} testID="night-oven-sheet">
      <View style={popup.modal}>
        <View style={styles.sheetHead}>
          <Portrait id="nonna-rosa" mood="happy" size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle}>Nonna’s night oven</Text>
            <View style={styles.sheetSub}>
              <MoonIcon size={16} />
              <Text style={popup.small}>{`Holds ${view.hours}`}</Text>
            </View>
          </View>
        </View>
        <Text style={[popup.small, { textAlign: 'center' }]}>{view.body}</Text>
        <Text style={[popup.small, { textAlign: 'center', fontFamily: F.semi, color: C.ink }]} testID="night-oven-leave">
          {view.leaveLine}
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 4, marginVertical: 6 }}>
          {view.tiers.map((t) => (
            <View key={t.tier} style={[styles.tierRow, t.state === 'owned' && styles.tierOwned]}>
              <View style={styles.sheetSub}>
                <MoonIcon size={16} />
                <Text style={styles.tierHours}>{t.hours}</Text>
              </View>
              {/* the price is basil only when you can buy it; otherwise ink, like any price you can't pay yet */}
              <Text
                style={[
                  popup.small,
                  { flexShrink: 1, textAlign: 'right', color: C.ink },
                  t.state === 'next' && !!next?.canBuy && { color: C.basilDark, fontFamily: F.semi },
                ]}
              >
                {t.note}
              </Text>
            </View>
          ))}
        </View>
        {next ? (
          <View style={{ alignSelf: 'stretch' }}>
            <BuyButton
              testID="buy-night-oven-sheet"
              label={`${next.title} · ${money(next.price)}`}
              enabled={next.canBuy}
              tone={next.lock ? 'nogain' : 'normal'}
              onPress={onBuy}
            />
          </View>
        ) : null}
        <Pressable testID="close-night-oven" accessibilityRole="button" accessibilityLabel="Close the night oven" onPress={onClose} style={styles.sheetClose}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The popup frame the welcome-back gift and this sheet share (the dim, the card, the small text). */
export const popup = StyleSheet.create({
  small: { fontFamily: F.regular, color: C.inkSoft, fontSize: 13 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modal: {
    backgroundColor: C.bg,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: C.ink,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: SHEET_MAX_W,
    gap: 8,
  },
});

const styles = StyleSheet.create({
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: C.cheeseDark,
  },
  tierOwned: { backgroundColor: '#FFF4E0' },
  tierHours: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch' },
  sheetTitle: { fontFamily: F.bold, fontSize: 22, color: C.ink },
  sheetSub: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sheetClose: {
    alignSelf: 'stretch',
    height: TAP.min,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.ink,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontFamily: F.bold, fontSize: 15, color: C.ink },
});
