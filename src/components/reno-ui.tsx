// The renovation's screens (v5.25, card U7): the offer and the new decor at the top of a shop's upgrade list, and the confirm screen. The words are in reno-model.ts (pure,
// tested); this file draws them. The reward moments are moment-ui.tsx. The confirm screen is a SHEETS slot (slots.tsx).
import { memo, useCallback, useMemo, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';

import { cityOf } from '../content/cities';
import type { NeighborhoodId } from '../content/types';
import { buttonTone } from './sidewalk-model';
import { renoShopOf, type RenoShop } from '../content/renovation';
import { canAfford } from '../engine/purchases';
import { type GameState } from '../engine/state';
import { useGame } from '../store/game-store';
import { C, F } from '../theme';
import { BuyButton } from './game-ui';
import { scrimStyle } from './moment-ui';
import { buyReno, renovateShop, useRenoUi } from './reno-state';
import { canRenovate } from '../engine/features/renovation';
import { rateKey, renoConfirm, renoDecorCards, renoOffer, stationLevels, type ConfirmView, type DecorCardView } from './reno-model';
import { DEFS, plaqueFrame } from './scene/renovation-art';
import { RenoDecor, RenoPlaque } from './scene/renovation-props';
import { StationCard } from './shop-ui';
import { sheetMaxHeight } from './sheet-height';
import { RENO_SHEET_MAX_W, TAP } from './tap-targets';

// ---------- the offer and the new decor, in the upgrade list ----------

const ICONS = new Map<string, ReactNode>();
/** M63: one element per icon, so the memoised StationCard sees the same prop on every tick. */
function cached(key: string, make: () => ReactNode): ReactNode {
  let el = ICONS.get(key);
  if (el === undefined) {
    el = make();
    ICONS.set(key, el);
  }
  return el;
}

const plaqueIcon = (set: RenoShop | '', level: number): ReactNode =>
  cached(`plaque:${set}:${level}`, () => (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={34} height={30} viewBox="-20 -14 40 28">
      <RenoPlaque frame={plaqueFrame(set)} level={level} />
    </Svg>
  ));

const decorIcon = (set: RenoShop, thing: string): ReactNode =>
  cached(`decor:${set}:${thing}`, () => {
    const box = DEFS[`${set}/${thing}`]?.box ?? { x0: -16, x1: 16, y0: -30, y1: 2 };
    const hw = Math.max(box.x1 - box.x0, 8) + 4;
    const hh = box.y1 - box.y0 + 4;
    return (
      <Svg
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        width={30}
        height={30}
        viewBox={`${(box.x0 + box.x1) / 2 - hw / 2} ${box.y0 - 2} ${hw} ${hh}`}
      >
        <RenoDecor thing={thing} w={32} />
      </Svg>
    );
  });

/** One handler for the whole block (the cards are memoised): `reno:<shop>` opens the confirm screen, `item:<shop>:<id>` buys a decor item. */
const onRenoKey = (key: string): boolean => {
  const [what, shop, item] = key.split(':');
  if (what === 'reno') return useRenoUi.getState().openConfirm(shop);
  return buyReno(shop, item);
};

const OfferCard = memo(function OfferCard(p: {
  shop: string;
  title: string;
  level: string;
  detail: string;
  label: string;
  canBuy: boolean;
  locked: boolean;
  icon: ReactNode;
}) {
  return (
    <StationCard
      testID={p.locked ? 'renovate-locked' : 'renovate-offer'}
      icon={p.icon}
      title={p.title}
      titleLines={3}
      detail={p.locked || !p.level ? p.detail : `${p.level} · ${p.detail}`}
      cost={p.locked ? null : 0}
      buyLabel={p.label}
      costLabel="Locked"
      canBuy={p.canBuy}
      muted={p.locked}
      tone={buttonTone({ lock: p.locked, gain: 1 })}
      buyKey={`reno:${p.shop}`}
      onBuyKey={onRenoKey}
    />
  );
});

const DecorCard = memo(function DecorCard(p: {
  shop: string;
  id: string;
  set: RenoShop;
  thing: string;
  name: string;
  detail: string;
  label: string;
  canBuy: boolean;
}) {
  return (
    <StationCard
      testID={`reno-decor-${p.thing}`}
      icon={decorIcon(p.set, p.thing)}
      title={p.name}
      detail={p.detail}
      cost={0}
      buyLabel={p.label}
      canBuy={p.canBuy}
      tone={buttonTone({ lock: false, gain: 1 })}
      buyKey={`item:${p.shop}:${p.id}`}
      onBuyKey={onRenoKey}
    />
  );
});

/** The top of a shop's upgrade list: the renovation (offer, hint or done) and the decor it unlocked that is still to buy. Nothing while Nonna teaches or before the shop has a head. */
export function RenoBlock({ game, id, teaching, part = 'top' }: { game: GameState; id: NeighborhoodId; teaching: boolean; part?: 'top' | 'foot' }) {
  const offer = renoOffer(game, id, teaching);
  const decor = teaching || part === 'foot' ? [] : renoDecorCards(game, id);
  const set = renoShopOf(id, cityOf(game)) ?? '';
  const level = game.renovation?.[id]?.level ?? 0;
  // D590: until the shop has its three stars the hint is one slim row under the grid; it takes no card's place at the top for days
  if (part === 'foot') {
    if (offer.kind !== 'locked') return null;
    return (
      <View style={styles.slim} testID="renovate-locked" accessible accessibilityLabel={`${offer.title}. ${offer.detail}`}>
        <View>{plaqueIcon(set, level + 1)}</View>
        <Text style={styles.slimText} numberOfLines={2}>
          <Text style={styles.maxedTitle}>{offer.title}</Text>
          {` · ${offer.detail}`}
        </Text>
      </View>
    );
  }
  if (offer.kind === 'hidden' && decor.length === 0) return null;
  return (
    <>
      {offer.kind === 'offer' && (
        <OfferCard
          shop={id}
          title={offer.title}
          level={offer.level}
          detail={offer.detail}
          label={offer.label}
          canBuy={offer.canBuy}
          locked={false}
          icon={plaqueIcon(set, level + 1)}
        />
      )}
      {offer.kind === 'maxed' && (
        <View style={styles.maxed} testID="renovate-maxed">
          <View>{plaqueIcon(set, 3)}</View>
          <View style={{ flex: 1 }}>
            <Text style={styles.maxedTitle}>{offer.title}</Text>
            <Text style={styles.maxedDetail}>{offer.detail}</Text>
          </View>
          <Text style={styles.maxedLabel}>{offer.label}</Text>
        </View>
      )}
      {decor.map((d: DecorCardView) => (
        <DecorCard
          key={d.id}
          shop={id}
          id={d.id}
          set={d.set}
          thing={d.thing}
          name={d.name}
          detail={d.detail}
          label={d.label}
          canBuy={canAfford(game, d.price)}
        />
      ))}
    </>
  );
}

// ---------- the confirm screen ----------

function Column({ head, lines, mark }: { head: string; lines: string[]; mark: string }) {
  return (
    <View style={{ gap: 3 }}>
      <Text style={styles.colHead}>{head}</Text>
      {lines.map((l) => (
        <View key={l} style={styles.line}>
          <Text style={styles.mark}>{mark}</Text>
          <Text style={styles.lineText}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

function ConfirmBody({ view, onCancel }: { view: ConfirmView; onCancel: () => void }) {
  const onBuy = useCallback(() => renovateShop(view.shop), [view.shop]);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={[styles.sheet, { maxHeight: sheetMaxHeight(height, insets) }]} testID="reno-confirm-sheet" accessibilityViewIsModal>
      <Text style={styles.confirmTitle} accessibilityRole="header">
        {view.title}
      </Text>
      <Text style={styles.confirmLevel}>{view.level}</Text>
      {/* D591: the payoff first and big, so it is not buried in the right column's fourth block */}
      <View style={styles.hero} testID="reno-hero" accessible accessibilityLabel={view.hero.line}>
        <Text style={styles.heroMult}>{view.hero.mult}</Text>
        <Text style={styles.heroLine}>{view.hero.line.replace(/^\d+x\s*/, '')}</Text>
      </View>
      <ScrollView style={styles.cols} contentContainerStyle={styles.colsRow}>
        <View style={[styles.col, styles.colResets]} testID="reno-resets">
          <Text style={styles.colHead}>{view.resets.head}</Text>
          <Text style={styles.lineText}>{view.resets.line}</Text>
          {view.resets.stations.map((s) => (
            <View key={s} style={styles.line}>
              <Text style={[styles.mark, { color: C.tomato }]}>↺</Text>
              <Text style={styles.lineText}>{s}</Text>
            </View>
          ))}
          {view.resets.rate && (
            <Text style={styles.rateLine} testID="reno-rate-drop">
              {view.resets.rate}
            </Text>
          )}
        </View>
        <View style={[styles.col, { gap: 10 }]} testID="reno-keeps">
          <Column head={view.keeps.head} lines={view.keeps.lines} mark="✓" />
          <Column head={view.gains.head} lines={view.gains.lines.slice(1)} mark="+" />
        </View>
      </ScrollView>
      <View style={styles.foot}>
        <BuyButton testID="reno-confirm" label={view.button} enabled={view.canBuy} onPress={onBuy} noBurst name="Renovate" />
        <Pressable testID="reno-cancel" accessibilityRole="button" accessibilityLabel={view.cancel} onPress={onCancel} style={styles.cancel}>
          <Text style={styles.cancelText}>{view.cancel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The confirm screen: what starts over (left) and what the shop keeps and gains (right), the price on the button, "Not yet" always in view. */
export function RenoConfirmSheet() {
  const shop = useRenoUi((s) => s.confirm);
  // U44: only what the view reads, each a value that holds still between ticks: the shop's station levels as one string, the renovation table, the city and whether the player can pay
  // (the whole game is a new object on every tick)
  const levelsKey = useGame((s) => (shop ? stationLevels(s.game.shops[shop]) : ''));
  const levels = useGame((s) => s.game.renovation);
  const city = useGame((s) => s.game.city);
  const affordable = useGame((s) => !!shop && canRenovate(s.game, shop));
  // C220: the rate line reads the shop's earnings, which also move with its grade, a manager and a boost: its text is a key too
  const earnKey = useGame((s) => (shop ? rateKey(s.game, shop) : ''));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the keys above are the view's inputs; the game itself is read once per change of them
  const view = useMemo(() => (shop ? renoConfirm(useGame.getState().game, shop) : null), [shop, levelsKey, levels, city, affordable, earnKey]);
  const close = useRenoUi.getState().closeConfirm;
  if (!shop || !view) return null;
  return (
    <View style={scrimStyle()} testID="reno-confirm-scrim">
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={view.cancel} testID="reno-dim" />
      <ConfirmBody view={view} onCancel={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  maxed: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.panel,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: C.ink,
    padding: 8,
  },
  slim: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.panel,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.ink,
    borderStyle: 'dashed',
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 40,
  },
  slimText: { flex: 1, fontFamily: F.regular, fontSize: 12, color: C.inkSoft },
  maxedTitle: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  maxedDetail: { fontFamily: F.regular, fontSize: 12, color: C.inkSoft },
  maxedLabel: { fontFamily: F.bold, fontSize: 12, color: C.basilDark },
  sheet: {
    width: '100%',
    maxWidth: RENO_SHEET_MAX_W,
    backgroundColor: C.bg,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: C.ink,
    padding: 16,
    gap: 6,
  },
  confirmTitle: { fontFamily: F.bold, fontSize: 22, color: C.ink, textAlign: 'center' },
  confirmLevel: { fontFamily: F.semi, fontSize: 14, color: C.inkSoft, textAlign: 'center' },
  cols: { flexGrow: 0, flexShrink: 1 },
  colsRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 6 },
  col: { flex: 1, gap: 3 },
  colResets: { backgroundColor: '#FFE7E0', borderRadius: 12, borderWidth: 1.5, borderColor: C.tomato, padding: 8 },
  hero: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8, paddingVertical: 2 },
  heroMult: { fontFamily: F.bold, fontSize: 28, lineHeight: 32, color: C.basilDark },
  heroLine: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  rateLine: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: C.tomatoDark, paddingTop: 2 },
  colHead: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  line: { flexDirection: 'row', gap: 5, alignItems: 'flex-start' },
  mark: { fontFamily: F.bold, fontSize: 13, color: C.basilDark, width: 14, textAlign: 'center' },
  lineText: { flex: 1, fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: C.ink },
  foot: { gap: 6, paddingTop: 4 },
  cancel: { minHeight: TAP.min, borderRadius: 12, borderWidth: 2, borderColor: C.ink, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: F.bold, fontSize: 15, color: C.ink },
});
