// The renovation's screens (v5.25, card U7): the offer and the new decor at the top of a shop's upgrade list, the confirm screen, and the two reward moments (a renovation, and a
// free gift opened). The words are in reno-model.ts / moment-model.ts (pure, tested); this file draws them. The confirm screen and the moments are SHEETS slots (slots.tsx).
import { memo, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { cityOf } from '../content/cities';
import type { NeighborhoodId } from '../content/types';
import { buttonTone } from './sidewalk-model';
import { money } from '../engine/format';
import { renoShopOf, type RenoShop } from '../content/renovation';
import type { GameState } from '../engine/game';
import { useGame } from '../store/game-store';
import { C, F } from '../theme';
import { BuyButton, haptic } from './game-ui';
import {
  buttonAt,
  coinAt,
  frameAt,
  giftPlan,
  kickAt,
  MOMENT,
  MOMENT_COINS,
  popScale,
  type Bark,
  type Frame,
  type GiftPlan,
  type RenoPlan,
} from './moment-model';
import { emitCoin, emitPayout } from './pulse-bus';
import { Portrait } from './portrait/index';
import { buyReno, giftCount, renovateShop, useRenoUi } from './reno-state';
import { renoConfirm, renoDecorCards, renoOffer, type ConfirmView, type DecorCardView } from './reno-model';
import { DEFS, plaqueFrame } from './scene/renovation-art';
import { HeadFace } from './scene/head-face';
import { RenoDecor, RenoPlaque } from './scene/renovation-props';
import { useMotion } from './scene/clock';
import { StationCard } from './shop-ui';
import { TAP } from './tap-targets';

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
export function RenoBlock({ game, id, teaching }: { game: GameState; id: NeighborhoodId; teaching: boolean }) {
  const offer = renoOffer(game, id, teaching);
  const decor = teaching ? [] : renoDecorCards(game, id);
  const set = renoShopOf(id, cityOf(game)) ?? '';
  const level = game.renovation?.[id]?.level ?? 0;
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
      {offer.kind === 'locked' && (
        <OfferCard shop={id} title={offer.title} level="" detail={offer.detail} label="" canBuy={false} locked icon={plaqueIcon(set, level + 1)} />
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
        <DecorCard key={d.id} shop={id} id={d.id} set={d.set} thing={d.thing} name={d.name} detail={d.detail} label={d.label} canBuy={game.cash >= d.price} />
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
  return (
    <View style={styles.sheet} testID="reno-confirm-sheet" accessibilityViewIsModal>
      <Text style={styles.confirmTitle} accessibilityRole="header">
        {view.title}
      </Text>
      <Text style={styles.confirmLevel}>{view.level}</Text>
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
        </View>
        <View style={[styles.col, { gap: 10 }]} testID="reno-keeps">
          <Column head={view.keeps.head} lines={view.keeps.lines} mark="✓" />
          <Column head={view.gains.head} lines={view.gains.lines} mark="+" />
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
  const game = useGame((s) => (s.game && shop ? s.game : null));
  const close = useRenoUi.getState().closeConfirm;
  if (!shop || !game) return null;
  const view = renoConfirm(game, shop);
  if (!view) return null;
  return (
    <View style={styles.scrim} testID="reno-confirm-scrim">
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={view.cancel} testID="reno-dim" />
      <ConfirmBody view={view} onCancel={close} />
    </View>
  );
}

// ---------- the moments ----------

/** A moment's clock: whole ms since it started, ticking at 30 fps until its button is up (then it stops, and the moment closes itself after `autoCloseMs`). */
function useMoment(plan: RenoPlan | GiftPlan, onClose: () => void) {
  const [ms, setMs] = useState(0);
  const target = useRef<ComponentRef<typeof View>>(null);
  const done = useRef(false);
  const close = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onClose();
  }, [onClose]);
  useEffect(() => {
    const t0 = Date.now();
    const end = buttonAt(plan);
    const id = setInterval(() => {
      const at = Date.now() - t0;
      setMs(Math.min(at, end));
      if (at >= end) clearInterval(id);
    }, 33);
    // the coins leave the middle of the moment for the cash display, one by one; the cash text kicks with the first
    const flights: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < MOMENT_COINS; i++) {
      flights.push(
        setTimeout(
          () => {
            target.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => {
              emitCoin({ x: x + w / 2 + (i - 1) * 14, y: y + h / 2, ms: 460 });
              if (i === 0) emitPayout();
            });
          },
          coinAt(plan, i),
        ),
      );
    }
    haptic('success');
    const auto = setTimeout(close, end + MOMENT.autoCloseMs);
    return () => {
      clearInterval(id);
      clearTimeout(auto);
      flights.forEach(clearTimeout);
    };
  }, [plan, close]);
  return { ms, target, close };
}

function BarkBubble({ bark, shown }: { bark: Bark | null; shown: boolean }) {
  return (
    <View style={[styles.bark, { opacity: shown && bark ? 1 : 0 }]} testID="moment-bark" accessibilityElementsHidden={!shown}>
      {bark ? (
        <>
          {bark.speaker.who === 'nonna' ? (
            <Portrait id="nonna-rosa" mood="happy" size={40} />
          ) : (
            <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={40} height={44} viewBox="-20 -24 40 44">
              <HeadFace kind={bark.speaker.kind} name={bark.speaker.name} size={40} />
            </Svg>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.barkName}>{bark.speaker.name}</Text>
            <Text style={styles.barkText}>{bark.text}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

function Done({ label, frame, onPress }: { label: string; frame: Frame; onPress: () => void }) {
  return (
    <View style={{ alignSelf: 'stretch', opacity: frame.button ? 1 : 0 }} pointerEvents={frame.button ? 'auto' : 'none'}>
      <BuyButton testID="moment-done" label={label} enabled={frame.button} onPress={() => (onPress(), true)} noBurst />
    </View>
  );
}

/** The renovation moment: the plaque drops in, the multiplier counts up (x1 to xN), coins fly to the cash, the cast answers. It ends on the shop's upgrade list, where the decor is. */
export function RenoMoment({ plan, onClose }: { plan: RenoPlan; onClose: () => void }) {
  const { ms, target, close } = useMoment(plan, onClose);
  const frame = frameAt(plan, ms);
  const { slide } = useMotion();
  const set = renoShopOf(plan.shop, cityOf(useGame.getState().game)) ?? '';
  const pop = slide ? popScale(frame.entry) : 1;
  const kick = slide ? kickAt(plan, ms) : 0;
  return (
    <View style={styles.scrim} testID="moment-reno" accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.momentHead} accessibilityRole="header">
          {plan.shopName}
        </Text>
        <View
          ref={target}
          style={[styles.plaqueBox, { opacity: frame.entry > 0 ? 1 : 0, transform: [{ scale: pop }] }]}
          testID="moment-plaque"
          accessibilityLabel={plan.plaque}
        >
          <Svg width={188} height={130} viewBox="-22 -15 44 30">
            <RenoPlaque frame={plaqueFrame(set)} level={plan.level} />
          </Svg>
        </View>
        <Text style={styles.plaqueLine}>{plan.plaque}</Text>
        <Text style={[styles.mult, { transform: [{ scale: 1 + kick * 0.3 }] }]} testID="moment-mult" accessibilityLiveRegion="polite">
          {`${frame.mult}x`}
        </Text>
        <Text style={[styles.banner, { opacity: frame.banner ? 1 : 0 }]} testID="moment-banner">
          {plan.banner}
        </Text>
        <BarkBubble bark={plan.bark} shown={frame.bark} />
        <Done label={plan.done} frame={frame} onPress={close} />
      </View>
    </View>
  );
}

/** The gift box, its lid lifting off: `open` 0 (shut) to 1 (open, light pouring out). */
function GiftArt({ open }: { open: number }) {
  return (
    <View style={styles.giftBox}>
      <Svg width={170} height={150} viewBox="-17 -30 34 30" style={StyleSheet.absoluteFill}>
        <Circle cx={0} cy={-10} r={4 + open * 13} fill="#FFE08A" opacity={0.15 + open * 0.45} />
        <Circle cx={0} cy={-10} r={2 + open * 8} fill="#FFF3C4" opacity={open * 0.8} />
        <Rect x={-8} y={-11} width={16} height={11} rx={1.4} fill="#D9443A" stroke="#3B1F14" strokeWidth={1} />
        <Rect x={-2} y={-11} width={4} height={11} fill="#F2C94C" stroke="#3B1F14" strokeWidth={0.8} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: -open * 38 }, { rotate: `${-open * 16}deg` }] }]}>
        <Svg width={170} height={150} viewBox="-17 -30 34 30">
          <G>
            <Rect x={-9} y={-15} width={18} height={5} rx={1.4} fill="#E8605A" stroke="#3B1F14" strokeWidth={1} />
            <Rect x={-2} y={-15} width={4} height={5} fill="#F2C94C" stroke="#3B1F14" strokeWidth={0.8} />
            <Path
              d="M0 -15 Q-7 -22 -7 -17.4 Q-6.6 -15 0 -15 Q6.6 -15 7 -17.4 Q7 -22 0 -15 Z"
              fill="#F2C94C"
              stroke="#3B1F14"
              strokeWidth={1}
              strokeLinejoin="round"
            />
            <Circle cx={0} cy={-15.2} r={1.7} fill="#E3B52E" stroke="#3B1F14" strokeWidth={0.7} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

/** The gift moment: the box opens centre stage, the cash (and the diamonds, when it holds any) count up, coins fly to the cash, a cast member answers. */
export function GiftMoment({ plan, onClose }: { plan: GiftPlan; onClose: () => void }) {
  const { ms, target, close } = useMoment(plan, onClose);
  const frame = frameAt(plan, ms);
  const { slide } = useMotion();
  return (
    <View style={styles.scrim} testID="moment-gift" accessibilityViewIsModal>
      <View style={styles.card}>
        <View ref={target} testID="moment-box">
          <GiftArt open={slide ? frame.entry : 1} />
        </View>
        <Text style={styles.cash} testID="moment-cash" accessibilityLiveRegion="polite">
          {`+${money(frame.cash)}`}
        </Text>
        {plan.diamonds > 0 ? (
          <Text style={styles.gems} testID="moment-diamonds">
            {`+${frame.diamonds} 💎`}
          </Text>
        ) : null}
        <Text style={[styles.banner, { opacity: frame.banner ? 1 : 0 }]} testID="moment-banner">
          {plan.banner}
        </Text>
        <BarkBubble bark={plan.bark} shown={frame.bark} />
        <Done label={plan.done} frame={frame} onPress={close} />
      </View>
    </View>
  );
}

/** The SHEETS slot's moment layer: the renovation's moment, or the claimed gift's. Nothing starts under a story scene or the welcome-back popup; it waits for them. */
export function MomentLayer() {
  const reno = useRenoUi((s) => s.moment);
  const gift = useGame((s) => s.giftClaimed);
  const covered = useGame((s) => !!s.playing || !!s.offline || !s.titleDone);
  if (covered) return null;
  if (reno) return <RenoMoment key={`reno-${reno.shop}-${reno.level}`} plan={reno} onClose={useRenoUi.getState().endMoment} />;
  if (gift) return <GiftHost key={`gift-${gift.at}`} cash={gift.cash} diamonds={gift.diamonds} />;
  return null;
}

function GiftHost({ cash, diamonds }: { cash: number; diamonds: number }) {
  const [plan] = useState(() => {
    const g = useGame.getState().game;
    return giftPlan(g, { cash, diamonds }, giftCount(g));
  });
  return <GiftMoment plan={plan} onClose={useGame.getState().ackGift} />;
}

/** The moment on screen (or about to be): the main screen holds everything else back while it is. */
export const useMomentUp = (): boolean => {
  const reno = useRenoUi((s) => !!s.moment);
  const gift = useGame((s) => !!s.giftClaimed);
  return reno || gift;
};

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
  maxedTitle: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  maxedDetail: { fontFamily: F.regular, fontSize: 12, color: C.inkSoft },
  maxedLabel: { fontFamily: F.bold, fontSize: 12, color: C.basilDark },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(30,14,8,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '92%',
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
  colHead: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  line: { flexDirection: 'row', gap: 5, alignItems: 'flex-start' },
  mark: { fontFamily: F.bold, fontSize: 13, color: C.basilDark, width: 14, textAlign: 'center' },
  lineText: { flex: 1, fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: C.ink },
  foot: { gap: 6, paddingTop: 4 },
  cancel: { minHeight: TAP.min, borderRadius: 12, borderWidth: 2, borderColor: C.ink, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: C.bg,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: C.ink,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  momentHead: { fontFamily: F.bold, fontSize: 22, color: C.ink },
  plaqueBox: { width: 188, height: 130, alignItems: 'center', justifyContent: 'center' },
  plaqueLine: { fontFamily: F.semi, fontSize: 14, color: C.inkSoft, textAlign: 'center' },
  mult: { fontFamily: F.bold, fontSize: 60, lineHeight: 68, color: C.basilDark },
  banner: { fontFamily: F.bold, fontSize: 17, color: C.ink, textAlign: 'center', minHeight: 24 },
  bark: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: C.ink,
    padding: 8,
    minHeight: 64,
  },
  barkName: { fontFamily: F.bold, fontSize: 12, color: C.tomato },
  barkText: { fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: C.ink },
  giftBox: { width: 170, height: 150 },
  cash: { fontFamily: F.bold, fontSize: 48, lineHeight: 54, color: C.basilDark },
  gems: { fontFamily: F.bold, fontSize: 26, color: C.ink },
});
