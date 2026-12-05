// Neighborhood tabs and the compact upgrade cards under the pizzeria cutaway.
import { memo, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { emitAudio } from '../audio/bus';
import { cityOf } from '../content/cities';
import type { NeighborhoodDef } from '../content/cities/types';
import type { NeighborhoodId } from '../content/types';
import { money, rate } from '../engine/format';
import * as Game from '../engine/economy';
import * as GamePurchases from '../engine/purchases';
import * as GameState from '../engine/state';
import { C, F } from '../theme';
import { LockIcon } from './icons';
import { lotView, piesToGo } from './city-model';
import { buildChipHint, buildChipSub, cardLook, type ButtonTone } from './sidewalk-model';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BuyButton, haptic } from './game-ui';
import type { CoachTargetRef } from './coach/targets';
import { showLockedTabs } from '../engine/tutorial';
import { shopStars } from '../engine/features/mastery';
import { pipBits, showPips, starPips } from './endgame/mastery-model';
import { StarPips } from './endgame/star-pips';
import { rateSpoken } from './a11y-labels';
import { setChip } from './set-chip-model';

export function ShopTabs({
  game,
  boostMult = 1,
  onSelect,
  onBuild,
  onHeld,
}: {
  game: GameState.GameState;
  /** The running income boost: the chips show what the shop earns now. */ boostMult?: number;
  onSelect: (id: NeighborhoodId) => void;
  onBuild: (id: NeighborhoodId) => boolean;
  /** C176: a tap on a tab a chapter holds shut opens the Story tab, as the City's row does; without it the tab stays unpressable. */
  onHeld?: () => void;
}) {
  // v5.18: the tabs are the current city's neighbourhoods
  const NEIGHBORHOODS = cityOf(game).neighbourhoods;
  const next = GamePurchases.nextToBuild(game);
  const scroller = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void } | null>(null);
  const activeIdx = NEIGHBORHOODS.findIndex((n) => n.id === game.active);
  // Keep the active pizzeria's tab in view, snapped so the strip always starts on a tab edge.
  const xs = useRef<number[]>([]);
  const [offsets, setOffsets] = useState<number[]>([]);
  // U4: no padlocked tabs before the first head is hired (the built shops, the active one and the next to build stay)
  const lockedShown = showLockedTabs(game);
  const hidden = (n: NeighborhoodDef) => !lockedShown && !game.shops[n.id].built && next?.id !== n.id && game.active !== n.id;
  const tabCount = NEIGHBORHOODS.filter((n) => !hidden(n)).length;
  const onTab = (i: number) => (e: { nativeEvent: { layout: { x: number } } }) => {
    xs.current[i] = e.nativeEvent.layout.x;
    if (xs.current.filter((v) => v !== undefined).length === tabCount) setOffsets(xs.current.map((x, i) => (i === 0 ? 0 : x - 6)));
  };
  const [dims, setDims] = useState({ content: 0, view: 0 });
  const [sx, setSx] = useState(0);
  const maxScroll = Math.max(0, dims.content - dims.view);
  // only snap to offsets the strip can actually reach, so the end clamp never leaves a sliver
  const reachable = offsets.filter((o) => o <= maxScroll + 0.5);
  useEffect(() => {
    const want = offsets[Math.max(0, activeIdx - 1)] ?? 0;
    const x = reachable.filter((o) => o <= want).pop() ?? 0;
    scroller.current?.scrollTo({ x, animated: true });
  }, [activeIdx, offsets, maxScroll]);
  return (
    <View style={styles.tabsWrap}>
      <ScrollView
        ref={scroller as never}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        snapToOffsets={reachable.length ? reachable : undefined}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => setSx(e.nativeEvent.contentOffset.x)}
        onLayout={(e) => setDims((d) => ({ ...d, view: e.nativeEvent.layout.width }))}
        onContentSizeChange={(w) => setDims((d) => ({ ...d, content: w }))}
      >
        {NEIGHBORHOODS.map((n, i) => {
          const shop = game.shops[n.id];
          const active = game.active === n.id;
          if (hidden(n)) return null;
          if (!shop.built && next?.id !== n.id) {
            return (
              <View key={n.id} onLayout={onTab(i)} style={[styles.tab, styles.tabLocked]}>
                <LockIcon size={16} />
              </View>
            );
          }
          if (!shop.built) {
            // G87: held back by Nonna's takeover, the tab is a dashed, unpressable lot with the City screen's countdown ("Nonna in 110"), not a green "Build"
            const lot = lotView(game, n);
            if (lot.locked) {
              const sub = lot.pinsLeft !== null ? piesToGo(lot.pinsLeft, game.city) : lot.pin;
              const body = (
                <>
                  <Text style={[styles.tabName, { color: C.inkSoft }]}>+ {n.name}</Text>
                  <Text style={[styles.tabSub, { color: C.inkSoft }]} numberOfLines={1}>
                    {/* D503: "N pies to go" formatted from the lot's own count (city-model lotView.pinsLeft), not a slice of the pin */}
                    {sub}
                  </Text>
                </>
              );
              // C176: held by a chapter, the tab is a button to the Story tab, where that chapter's tasks are
              if (lot.kind === 'chapter' && onHeld)
                return (
                  <Pressable
                    key={n.id}
                    onLayout={onTab(i)}
                    testID={`build-${n.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${n.name}, ${sub}. Opens the Story tab`}
                    onPress={() => {
                      haptic('light');
                      onHeld();
                    }}
                    style={[styles.tab, styles.tabBuild, styles.tabHeld]}
                  >
                    {body}
                  </Pressable>
                );
              return (
                <View
                  key={n.id}
                  onLayout={onTab(i)}
                  testID={`build-${n.id}`}
                  accessibilityState={{ disabled: true }}
                  style={[styles.tab, styles.tabBuild, styles.tabHeld]}
                >
                  {body}
                </View>
              );
            }
            const can = GamePurchases.canAfford(game, n.buildCost);
            // while the Pier 9 bid is on offer, building spends the cash saved for it: say so beside the price
            const warn = buildChipHint(game);
            return (
              <Pressable
                key={n.id}
                onLayout={onTab(i)}
                testID={`build-${n.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Build ${n.name}, ${buildChipSub(n.buildCost, warn)}`}
                accessibilityState={{ disabled: !can }}
                onPress={() => {
                  const ok = onBuild(n.id);
                  haptic(ok ? 'success' : 'error');
                }}
                style={[styles.tab, styles.tabBuild, can && styles.tabBuildReady]}
              >
                <Text style={[styles.tabName, { color: can ? '#fff' : C.ink }]}>+ {n.name}</Text>
                {/* D404: with the Pier 9 warning the price and the warning share the second line, so the chip stays two lines tall */}
                <Text style={[styles.tabSub, { color: can ? '#fff' : C.tomato }]} numberOfLines={1}>
                  {buildChipSub(n.buildCost, warn)}
                </Text>
              </Pressable>
            );
          }
          const eps = Game.shopEarnings(game, n.id) * boostMult;
          const chip = setChip(game, n.id);
          return (
            <Pressable
              key={n.id}
              onLayout={onTab(i)}
              testID={`tab-${n.id}`}
              accessibilityRole="tab"
              accessibilityLabel={`${n.name}, ${
                Game.runsItself(shop) ? rateSpoken(rate(eps)) : 'you run it'
              }${showPips(shop) ? `, ${shopStars(shop, cityOf(game))} of 3 stars` : ''}${chip ? `, ${chip.label} pieces` : ''}`}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) emitAudio({ type: 'click' });
                onSelect(n.id);
              }}
              style={[styles.tab, { borderColor: n.color }, active && styles.tabActive]}
            >
              <Text style={styles.tabName}>{n.name}</Text>
              <Text style={[styles.tabSub, (active || !Game.runsItself(shop)) && { color: C.ink }]}>{Game.runsItself(shop) ? rate(eps) : 'you run it'}</Text>
              {/* v5.15: the shop's three mastery stars (heads, Flagship, golden ovens) */}
              {/* D589: on a cream chip, so gold stars never vanish on the gold selected tab */}
              {showPips(shop) && (
                <View style={styles.pipChip}>
                  <StarPips testID={`stars-${n.id}`} bits={pipBits(starPips(shop, cityOf(game)))} size={10} />
                </View>
              )}
              {/* D586: a half set shows only in its own shop, so its tab says how far along it is */}
              {chip && (
                <Text testID={`set-chip-${n.id}`} style={styles.setChip} numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no">
                  {chip.text}
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      {/* edge fades so a clipped tab reads as "scroll for more" */}
      {/* hide each fade when the strip is already at that end */}
      {(['l', 'r'] as const)
        .filter((side) => (side === 'l' ? sx > 2 : sx < maxScroll - 2))
        .map((side) => (
          <Svg
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            key={side}
            width={30}
            height="100%"
            style={[styles.tabFade, side === 'l' ? { left: 0 } : { right: 0 }]}
            viewBox="0 0 30 10"
            preserveAspectRatio="none"
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id={`tf-${side}`} x1={side === 'l' ? '0' : '1'} y1="0" x2={side === 'l' ? '1' : '0'} y2="0">
                <Stop offset="0" stopColor="#B52C1C" stopOpacity={1} />
                <Stop offset="0.3" stopColor="#B52C1C" stopOpacity={0.95} />
                <Stop offset="1" stopColor="#B52C1C" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={30} height={10} fill={`url(#tf-${side})`} />
          </Svg>
        ))}
    </View>
  );
}

/** M63: memoised on primitive props; `icon` must be a cached element and the buy handler stable (use `buyKey` + one `onBuyKey` for a list). */
export const StationCard = memo(StationCardView);

function StationCardView(props: {
  icon: ReactNode;
  title: string;
  /** Lines the title may take (default 2); the renovation offer's "Renovate Downtown for 2x income" needs 3 in a half-width card. */
  titleLines?: number;
  level?: string;
  detail: string;
  cost: number | null;
  costLabel?: string;
  canBuy: boolean;
  onBuy?: () => boolean | void;
  /** A list passes one stable handler and each card's key, instead of a new closure per card per render. */
  buyKey?: string;
  onBuyKey?: (key: string) => boolean | void;
  testID?: string;
  wide?: boolean;
  muted?: boolean;
  /** Button tone from `buttonTone` (sidewalk-model.ts): `nogain` draws the flat look; `expand` is the amber Expand buy. */
  tone: ButtonTone;
  /** Replaces the price on the button (the drawer's "Expand · $500" on a station that only the level cap locks, D413). */
  buyLabel?: string;
  /** The Coach can point at this card (v5.20): the screen gives it the ref of the target (one card has one; the others cost nothing). */
  rootRef?: CoachTargetRef;
}) {
  // D419: a card you can afford has the 2 pt crust-brown outline on a solid face; no card is tinted or named as the limit (v5.22)
  const look = cardLook(props.canBuy);
  const { onBuy, onBuyKey, buyKey } = props;
  const press = useCallback(() => (onBuyKey && buyKey !== undefined ? onBuyKey(buyKey) : onBuy?.()), [onBuy, onBuyKey, buyKey]);
  return (
    <View
      ref={props.rootRef}
      onLayout={props.rootRef?.onLayout}
      style={[
        styles.card,
        props.wide && styles.cardWide,
        props.canBuy
          ? { borderColor: look.borderColor, borderWidth: look.borderWidth, backgroundColor: look.backgroundColor, padding: 5 + (2.5 - look.borderWidth) }
          : null,
        props.muted && !props.canBuy && styles.cardMuted,
      ]}
    >
      <View style={styles.cardHead}>
        <View style={styles.icon}>{typeof props.icon === 'string' ? <Text style={styles.iconText}>{props.icon}</Text> : props.icon}</View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={props.titleLines ?? 2}>
            {props.title}
            {props.level ? <Text style={styles.level}> {props.level}</Text> : null}
          </Text>
          <Text style={styles.detail} numberOfLines={4}>
            {/* a line may break before a "·", never after it */}
            {props.detail.replace(/ · /g, ' ·\u00A0')}
          </Text>
        </View>
      </View>
      <View style={props.wide ? { width: 96 } : undefined}>
        <BuyButton
          compact
          name={props.title}
          tone={props.tone}
          testID={props.testID}
          label={props.cost === null ? (props.costLabel ?? 'MAX') : (props.buyLabel ?? money(props.cost))}
          enabled={props.canBuy}
          onPress={press}
        />
      </View>
    </View>
  );
}

const shadow = Platform.select({
  web: { boxShadow: '0 3px 0 rgba(59,31,20,0.18)' } as object,
  default: { shadowColor: '#3B1F14', shadowOpacity: 0.18, shadowRadius: 0, shadowOffset: { width: 0, height: 3 } },
});

const styles = StyleSheet.create({
  tabsWrap: { flexGrow: 0, backgroundColor: C.tomatoDark },
  tabFade: { position: 'absolute', top: 0, bottom: 0 },
  tabs: { paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
  tab: { minWidth: 86, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#fff', borderWidth: 2.5, alignItems: 'center' },
  tabActive: { backgroundColor: C.cheese, borderColor: '#FFFFFF', borderWidth: 3, transform: [{ translateY: -1 }] },
  tabName: { fontFamily: F.bold, fontSize: 13, color: C.ink },
  tabSub: { fontFamily: F.semi, fontSize: 11, color: C.basilDark },
  pipChip: { backgroundColor: '#FFF6E3', borderRadius: 6, paddingHorizontal: 4, borderWidth: 1, borderColor: 'rgba(59,31,20,0.25)' },
  setChip: { fontFamily: F.bold, fontSize: 10, lineHeight: 12, color: C.tomatoDark },
  tabLocked: { minWidth: 40, backgroundColor: 'rgba(255,255,255,0.25)', borderColor: 'transparent', justifyContent: 'center' },
  tabLockedText: { fontSize: 14 },
  tabBuild: { borderStyle: 'dashed', borderColor: C.cheese, backgroundColor: '#FFF4E0' },
  tabHeld: { backgroundColor: 'rgba(255,255,255,0.55)', borderColor: C.cheeseDark },
  tabBuildReady: { backgroundColor: C.basil, borderColor: '#fff', borderStyle: 'solid' },

  card: {
    justifyContent: 'space-between',
    width: '48.5%',
    backgroundColor: C.panel,
    borderRadius: 16,
    padding: 5,
    gap: 5,
    borderWidth: 2.5,
    borderColor: C.ink,
    ...shadow,
  },
  cardWide: { width: '100%', flexDirection: 'row', alignItems: 'flex-start' },
  // D419: only a card that cannot be bought fades; a buyable one (Ovens on a shop with no manager) stays at full strength
  cardMuted: { opacity: 0.6 },
  cardHead: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', flex: 1 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFE9C7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: C.cheeseDark,
  },
  iconText: { fontSize: 19 },
  title: { fontFamily: F.bold, color: C.ink, fontSize: 14 },
  level: { fontFamily: F.semi, color: C.inkSoft, fontSize: 12 },
  detail: { fontFamily: F.regular, color: C.inkSoft, fontSize: 11.5, lineHeight: 14 },
});
