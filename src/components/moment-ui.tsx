// The two reward moments (v5.25, card U7): a renovation's, and a free gift opened. The words and the numbers are moment-model.ts (pure, tested); this file draws them and runs their
// clock. The moments are a SHEETS slot (slots.tsx); the confirm screen and the upgrade list's cards are reno-ui.tsx.
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { cityOf } from '../content/cities';
import { renoShopOf } from '../content/renovation';
import { money } from '../engine/format';
import { useGame } from '../store/game-store';
import { C, F } from '../theme';
import { BuyButton, haptic } from './game-ui';
import { SHEET_MAX_W } from './tap-targets';
import {
  buttonAt,
  coinAt,
  fireOnce,
  forgetMoment,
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
import { multiplierText } from './multiplier';
import { Portrait } from './portrait/index';
import { giftCount, useRenoUi } from './reno-state';
import { plaqueFrame } from './scene/renovation-art';
import { HeadFace } from './scene/head-face';
import { RenoPlaque } from './scene/renovation-props';
import { useMotion } from './scene/clock';

/** A moment's clock: whole ms since it started, ticking at 30 fps until its button is up (then it stops, and the moment closes itself after `autoCloseMs`). */
function useMoment(momentKey: string, plan: RenoPlan | GiftPlan, onClose: () => void) {
  const [ms, setMs] = useState(0);
  const target = useRef<ComponentRef<typeof View>>(null);
  const done = useRef(false);
  const close = useCallback(() => {
    if (done.current) return;
    done.current = true;
    forgetMoment(momentKey);
    onClose();
  }, [onClose, momentKey]);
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
            // C214: a coin that already left before the moment was covered does not leave again when it is uncovered
            if (!fireOnce(momentKey, `coin${i}`)) return;
            target.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => {
              emitCoin({ x: x + w / 2 + (i - 1) * 14, y: y + h / 2, ms: 460 });
              if (i === 0) emitPayout();
            });
          },
          coinAt(plan, i),
        ),
      );
    }
    if (fireOnce(momentKey, 'haptic')) haptic('success');
    const auto = setTimeout(close, end + MOMENT.autoCloseMs);
    return () => {
      clearInterval(id);
      clearTimeout(auto);
      flights.forEach(clearTimeout);
    };
  }, [plan, close, momentKey]);
  return { ms, target, close };
}

function BarkBubble({ bark, shown }: { bark: Bark | null; shown: boolean }) {
  // D592: nothing is reserved for a line that is not up yet, so the card is no taller than what it shows
  if (!shown || !bark) return null;
  return (
    <View style={styles.bark} testID="moment-bark">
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
  if (!frame.button) return null;
  return (
    <View style={{ alignSelf: 'stretch' }}>
      <BuyButton testID="moment-done" label={label} enabled onPress={() => (onPress(), true)} noBurst />
    </View>
  );
}

/** The renovation moment: the plaque drops in, the multiplier counts up (x1 to xN), coins fly to the cash, the cast answers. It ends on the shop's upgrade list, where the decor is. */
export function RenoMoment({ plan, onClose }: { plan: RenoPlan; onClose: () => void }) {
  const { ms, target, close } = useMoment(`reno-${plan.shop}-${plan.level}`, plan, onClose);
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
          {multiplierText(frame.mult)}
        </Text>
        {frame.banner && (
          <Text style={styles.banner} testID="moment-banner">
            {plan.banner}
          </Text>
        )}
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
export function GiftMoment({ plan, onClose, momentKey = 'gift' }: { plan: GiftPlan; onClose: () => void; momentKey?: string }) {
  const { ms, target, close } = useMoment(momentKey, plan, onClose);
  const frame = frameAt(plan, ms);
  const { slide } = useMotion();
  return (
    <View style={styles.scrim} testID="moment-gift" accessibilityViewIsModal>
      <View style={styles.card}>
        <View ref={target} testID="moment-box">
          <GiftArt open={slide ? frame.entry : 1} />
        </View>
        {/* D592: the numbers are not drawn until the lid is off ("+$0" was the first frame), and the first one drawn is never 0 */}
        {frame.entry >= 1 && (
          <Text style={styles.cash} testID="moment-cash" accessibilityLiveRegion="polite">
            {`+${money(Math.max(frame.cash, plan.cash > 0 ? 1 : 0))}`}
          </Text>
        )}
        {frame.entry >= 1 && plan.diamonds > 0 ? (
          <Text style={styles.gems} testID="moment-diamonds">
            {`+${Math.max(frame.diamonds, 1)} 💎`}
          </Text>
        ) : null}
        {frame.banner && (
          <Text style={styles.banner} testID="moment-banner">
            {plan.banner}
          </Text>
        )}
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
  if (gift) return <GiftHost key={`gift-${gift.at}`} at={gift.at} cash={gift.cash} diamonds={gift.diamonds} />;
  return null;
}

function GiftHost({ at, cash, diamonds }: { at: number; cash: number; diamonds: number }) {
  const [plan] = useState(() => {
    const g = useGame.getState().game;
    return giftPlan(g, { cash, diamonds }, giftCount(g));
  });
  return <GiftMoment plan={plan} momentKey={`gift-${at}`} onClose={useGame.getState().ackGift} />;
}

/** The moment on screen (or about to be): the main screen holds everything else back while it is. */
export const useMomentUp = (): boolean => {
  const reno = useRenoUi((s) => !!s.moment);
  const gift = useGame((s) => !!s.giftClaimed);
  return reno || gift;
};

/** The dim behind a moment (and the confirm screen, which shares it). */
export const scrimStyle = () => styles.scrim;

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.scrimDeep,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: SHEET_MAX_W,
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
  banner: { fontFamily: F.bold, fontSize: 17, color: C.ink, textAlign: 'center' },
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
