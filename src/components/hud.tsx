// The HUD: the cash pill with its rate line, the scrapbook, task list, gift and city buttons, and the goal bar with its cheer.
import React, { memo, useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { cashText, goalAmount } from '../engine/format';
import { easeOutCubic } from '../lib/math';
import { C, F } from '../theme';
import { haptic } from './buy-button';
import { useCoachTarget } from './coach/targets';
import { cashFont, HUD_GAP, HUD_ICON, rateLine } from './endgame/fit-model';
import {
  GOAL_BAR,
  GOAL_CHEVRON,
  GOAL_FLASH_MS,
  GOAL_FONT_MAX_SCALE,
  GOAL_GAP,
  CHEER_RIBBON_FADE,
  CHEER_RIBBON_MS,
  GOAL_LAYOUT,
  GOAL_PAD,
  goalBarLayout,
  goalLine,
  goalWords,
  type GoalCheer,
  type GoalSpan,
} from './goal-model';
import { BookIcon, ClipboardIcon, GiftIcon, MapIcon } from './icons';
import { onPayout, setCoinTarget } from './pulse-bus';
import { useMotion } from './scene/clock';
import { GOAL_BAR_H, GOAL_TAP_H, GOAL_TAP_ROOM, HUD_BUTTON_SLOP, HUD_PAD, HUD_ROW_H, HUD_STACK } from './tap-targets';
import { Z } from './z-order';

// X1 (v5.19-test): the red TEST pill and its panel. The require sits inside the literal env check, so the normal export folds it away and
// never collects src/dev/panel (src/dev/README.md; `npm run check:no-test-mode` proves it).
let TestPill: (() => React.JSX.Element) | null = null;
if (process.env.EXPO_PUBLIC_TEST_MODE === '1') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  TestPill = require('../dev/panel').TestPill;
}

const native = Platform.OS !== 'web';

/** Shows `target`, but counts up smoothly when it jumps (offline collect, big payouts). */
export function useCountUp(target: number) {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  shownRef.current = shown;
  useEffect(() => {
    const start = shownRef.current;
    const jump = target - start;
    if (jump <= 0 || jump < Math.max(50, start * 0.25)) {
      setShown(target);
      return;
    }
    const t0 = Date.now();
    const id = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / 900);
      setShown(start + jump * easeOutCubic(k));
      if (k >= 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [target]);
  return shown;
}

export interface Goal {
  label: string;
  /** G98: a shorter line for a narrow bar (goal-model `goalLine`). */
  short?: string;
  /** The shortest form, for the narrowest bar (goal-model `goalLine`). */
  tiny?: string;
  /** G124: a word the bar always shows (goal-model `goalLine`). */
  keep?: string;
  current: number;
  target: number;
  /** Shown instead of a money amount, e.g. "9/24". */
  text?: string;
  /** Shown instead of the amount, e.g. a trophy. */
  icon?: React.ReactNode;
  /** What a tap does (the chapter goal opens the task list). */
  onPress?: () => boolean | void;
  /** What the goal is: when it changes the bar flashes once (the chapter goal's task key). */
  key?: string;
  /** A full bar that says so: basil, its words white (a done chapter waiting on the story's pacing). */
  ready?: boolean;
}

export function Hud({
  topChips,
  cash,
  subtitle,
  boostText,
  goal,
  onScrapbook,
  onCity,
  newScenes,
  onTasks,
  tasksBadge = 0,
  onGift,
  giftDot = false,
  chips,
  scrapRing,
  coachLit = false,
  cheer = null,
  lift = false,
}: {
  /** G98: small round chips in the top row, after the gift (the HUD_TOP_CHIPS slot); the goal bar keeps its width. */ topChips?: React.ReactNode;
  /** The chips at the end of the goal row (the HUD_CHIPS slot); the screen passes `<Slots items={HUD_CHIPS} />`. */ chips?: React.ReactNode;
  /** The next story scene's progress ring around the scrapbook button, in whole 5% steps (0..20); none when undefined. */ scrapRing?: number;
  cash: number;
  subtitle: string;
  /** The running boost, "2× 10m": drawn in basil after the subtitle. */ boostText?: string;
  goal: Goal | null;
  onScrapbook: () => void;
  onCity: () => void;
  newScenes: number;
  onTasks?: () => void;
  tasksBadge?: number;
  onGift?: () => void;
  giftDot?: boolean;
  /** A coach step is lit on something else: the goal's green "tap!" pill stays quiet, so the screen has one call to action (S69). */
  coachLit?: boolean;
  /** D541: the goal's task was just done: a tick pops on the bar, and a done chapter gets a ribbon. `id` is new for each one. */
  cheer?: (GoalCheer & { id: number }) | null;
  /** D592: a reward moment is up: the bar stands over its dim (and takes no touch), so the coins land on a lit cash pill. */
  lift?: boolean;
}) {
  const shown = useCountUp(cash);
  const [flash] = useState(() => new Animated.Value(1));
  // the cash text's window position: payout coins land on it (C81)
  const cashRef = useRef<ComponentRef<typeof Text>>(null);
  const counting = shown < cash - 0.5;
  useEffect(() => {
    const bump = (to: number) => {
      flash.setValue(to);
      Animated.spring(flash, { toValue: 1, friction: 4, useNativeDriver: native }).start();
    };
    if (counting) bump(1.15);
    // Every delivery that lands on the map gives the cash total a little kick.
    return onPayout(() => bump(1.08));
  }, [counting, flash]);
  // v5.20: the Coach's overlay cuts its hole round the cash pill and the goal bar
  const cashTarget = useCoachTarget('hud:cash');
  const goalTarget = useCoachTarget('hud:goal');
  const [goalW, setGoalW] = useState(0);
  // G101: the cash pill's measured width: the cash and its rate line are sized to fit it (the web build can't shrink text to fit)
  const [cashW, setCashW] = useState(0);
  const rate = cashW > 0 ? rateLine(subtitle, cashW, boostText ? boostText.length + 5 : 0) : null;
  // D477: a money goal's amount is drawn from its cash and target, so the fit counts it too (goalLine only knew a goal's own `text`)
  const line = goal ? goalLine(goal.text === undefined && goal.short ? { ...goal, text: goalAmount(goal.current, goal.target) } : goal, goalW) : null;
  const shownLabel = line?.label ?? '';
  const shownText = line ? line.text : undefined;
  // the measured words/amount of the goal line: the two-tone seam snaps to their edges (G88)
  const [words, setWords] = useState<{ label: string; spans: GoalSpan[] }>({ label: '', spans: [] });
  const [amountSpan, setAmountSpan] = useState<GoalSpan | null>(null);
  // stable, so the memoised words never re-render for the HUD's sake (C104, C105)
  const onWords = useCallback((label: string, spans: GoalSpan[]) => setWords({ label, spans }), []);
  const onAmount = useCallback((span: GoalSpan) => setAmountSpan((p) => (p && p.x === span.x && p.w === span.w ? p : span)), []);
  // spans measured for another label (the goal just changed) are not used: until the new line reports, the seam is exact
  const measuredSpans = words.label === shownLabel && amountSpan ? [...words.spans, amountSpan] : [];
  const bar = goalBarLayout(goal?.current ?? 0, goal?.target ?? 0, !!goal?.ready && !coachLit, goalW, measuredSpans);
  const { pct, ready } = bar;
  // a task completing: the bar flashes once (opacity only, so Reduce Motion needs no other form) and moves on to the next task
  const goalKey = goal?.key;
  const [goalFlash] = useState(() => new Animated.Value(0));
  const lastKey = useRef(goalKey);
  useEffect(() => {
    if (lastKey.current === goalKey) return;
    const had = lastKey.current !== undefined;
    lastKey.current = goalKey;
    if (!had || goalKey === undefined) return;
    goalFlash.setValue(1);
    Animated.timing(goalFlash, { toValue: 0, duration: GOAL_FLASH_MS, useNativeDriver: native }).start();
  }, [goalKey, goalFlash]);
  // D541: the tick pops on the bar (spring in, hold, fade) and a finished chapter's ribbon rides under it for a moment
  const [tickPop] = useState(() => new Animated.Value(0));
  const [ribbonShow] = useState(() => new Animated.Value(0));
  const [ribbonOn, setRibbonOn] = useState(false);
  useEffect(() => {
    if (!cheer) return;
    tickPop.setValue(0);
    Animated.sequence([
      Animated.spring(tickPop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: native }),
      Animated.delay(450),
      Animated.timing(tickPop, { toValue: 0, duration: 200, useNativeDriver: native }),
    ]).start();
    if (!cheer.chapter) return;
    setRibbonOn(true);
    ribbonShow.setValue(0);
    Animated.sequence([
      Animated.timing(ribbonShow, { toValue: 1, duration: CHEER_RIBBON_FADE.in, useNativeDriver: native }),
      Animated.delay(CHEER_RIBBON_MS),
      Animated.timing(ribbonShow, { toValue: 0, duration: CHEER_RIBBON_FADE.out, useNativeDriver: native }),
    ]).start(() => setRibbonOn(false));
  }, [cheer, tickPop, ribbonShow]);
  return (
    <View style={[styles.hud, lift && { zIndex: Z.hudLift }]} pointerEvents={lift ? 'none' : 'auto'}>
      <View style={styles.hudTop}>
        <Pressable
          onPress={onScrapbook}
          style={styles.hudIcon}
          testID="open-scrapbook"
          accessibilityRole="button"
          accessibilityLabel={newScenes > 0 ? `Scrapbook, ${newScenes} new` : 'Scrapbook'}
          hitSlop={HUD_BUTTON_SLOP.scrapbook}
        >
          {scrapRing !== undefined && <ProgressRing step={scrapRing} />}
          <BookIcon size={32} />
          {newScenes > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{newScenes}</Text>
            </View>
          )}
        </Pressable>
        {/* v5.21: the clipboard shows from the start of the game (the task list); the gift once rewards unlock (its handler is passed) */}
        {onTasks && (
          <Pressable
            onPress={onTasks}
            style={styles.hudIcon}
            testID="open-tasks"
            accessibilityRole="button"
            accessibilityLabel={tasksBadge > 0 ? `Task list, ${tasksBadge} ready` : 'Task list'}
            hitSlop={HUD_BUTTON_SLOP.tasks}
          >
            <ClipboardIcon size={30} />
            {tasksBadge > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{tasksBadge}</Text>
              </View>
            )}
          </Pressable>
        )}
        <View
          ref={cashTarget}
          style={styles.cashPill}
          onLayout={(e) => {
            setCashW(e.nativeEvent.layout.width);
            cashTarget.onLayout();
          }}
        >
          <Animated.Text
            ref={cashRef}
            onLayout={() => cashRef.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => setCoinTarget(x + w / 2, y + h / 2))}
            style={[styles.cash, cashW > 0 && { fontSize: cashFont(cashText(Math.max(shown, cash)), cashW) }, { transform: [{ scale: flash }] }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            testID="cash"
          >
            {cashText(shown)}
          </Animated.Text>
          <Text style={[styles.perSec, rate && { fontSize: rate.size }]} numberOfLines={1}>
            {rate ? rate.text : subtitle}
            {boostText ? (
              <>
                {(rate ? rate.text : subtitle) ? ' · ' : ''}
                <Text style={styles.boostTail}>{`\u00A0${boostText}\u00A0`}</Text>
              </>
            ) : null}
          </Text>
        </View>
        {onGift && (
          <Pressable
            onPress={onGift}
            style={styles.hudIcon}
            testID="open-gift"
            accessibilityRole="button"
            accessibilityLabel={giftDot ? 'Daily gift, ready to claim' : 'Daily gift'}
            hitSlop={HUD_BUTTON_SLOP.gift}
          >
            <GiftIcon size={30} />
            {giftDot && <View style={styles.giftDot} />}
          </Pressable>
        )}
        {topChips}
        <Pressable
          onPress={onCity}
          style={styles.hudIcon}
          testID="open-city"
          accessibilityRole="button"
          accessibilityLabel="City map"
          hitSlop={HUD_BUTTON_SLOP.city}
        >
          <MapIcon size={32} />
        </Pressable>
      </View>
      {goal && (
        <View style={styles.goalRow}>
          <Pressable
            testID="goal"
            accessibilityRole="button"
            accessibilityLabel={`${ready ? 'Ready: ' : 'Goal: '}${goal.label}, ${shownText ?? goalAmount(goal.current, goal.target)}. Opens the task list`}
            accessibilityState={{ disabled: !goal.onPress }}
            disabled={!goal.onPress}
            onPress={() => {
              const ok = goal.onPress?.();
              haptic(ok ? 'success' : ok === false ? 'error' : 'light');
            }}
            onLayout={(e) => setGoalW(e.nativeEvent.layout.width)}
            style={styles.goalTap}
          >
            <View ref={goalTarget} onLayout={goalTarget.onLayout} style={[styles.goal, ready && styles.goalReady]}>
              <View style={[styles.goalFill, goalW > 0 ? { width: bar.fillW } : { width: `${pct * 100}%` }, ready && { backgroundColor: C.basil }]} />
              <GoalLine
                key={ready ? 'ready' : shownLabel}
                label={shownLabel}
                amount={shownText ?? goalAmount(goal.current, goal.target)}
                icon={goal.icon}
                tone={ready ? 'ready' : 'track'}
                onSpans={ready ? undefined : onWords}
                onAmount={ready ? undefined : onAmount}
              />
              <Animated.View pointerEvents="none" testID="goal-flash" style={[styles.goalFlash, { opacity: goalFlash }]} />
              {/* D297: the same line again in cream, clipped to the fill, so the part over the fill is light and the rest stays dark */}
              {bar.split ? (
                <View pointerEvents="none" style={[styles.goalClip, { width: bar.fillW }]}>
                  <View style={[styles.goalClipLine, { width: bar.innerW }]}>
                    <GoalLine label={shownLabel} amount={shownText ?? goalAmount(goal.current, goal.target)} icon={goal.icon} tone="fill" />
                  </View>
                </View>
              ) : null}
            </View>
            <Animated.View pointerEvents="none" testID="goal-tick" style={[styles.goalTick, { opacity: tickPop, transform: [{ scale: tickPop }] }]}>
              <Text style={styles.goalTickMark}>{'\u2713'}</Text>
            </Animated.View>
          </Pressable>
          {chips}
        </View>
      )}
      {ribbonOn && cheer?.chapter ? (
        <Animated.View
          pointerEvents="none"
          testID="goal-ribbon"
          accessibilityRole="alert"
          style={[styles.ribbon, { opacity: ribbonShow, transform: [{ translateY: ribbonShow.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }]}
        >
          <Text style={styles.ribbonText}>{`\u2713 ${cheer.text}`}</Text>
        </Animated.View>
      ) : null}
      {/* X1: overlaid on the HUD's lower right, so the row keeps its height; last in the HUD so it paints over the goal row's chips ("sales" tag) and takes the tap */}
      {TestPill && <TestPill />}
    </View>
  );
}

/** The ring round the scrapbook button: how far along the next story scene is. Primitive props, so it repaints only when the 5% step changes. */
const RING_R = 20;
const RING_LEN = 2 * Math.PI * RING_R;
const ProgressRing = memo(function ProgressRing({ step }: { step: number }) {
  const k = Math.max(0, Math.min(20, step)) / 20;
  // close to the next scene (90%+): the ring breathes, so the player knows a story is about to come
  const near = step >= 18;
  const [pulse] = useState(() => new Animated.Value(1));
  const { loops } = useMotion();
  useEffect(() => {
    if (!near || !loops) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [near, loops, pulse]);
  return (
    <Animated.View pointerEvents="none" style={[styles.ring, { opacity: pulse }]}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={HUD_ICON} height={HUD_ICON} viewBox="0 0 44 44">
        <Circle cx={22} cy={22} r={RING_R} stroke="rgba(255,255,255,0.28)" strokeWidth={3} fill="none" />
        {k > 0 && (
          <Circle
            cx={22}
            cy={22}
            r={RING_R}
            stroke={C.cheese}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${RING_LEN * k} ${RING_LEN}`}
            transform="rotate(-90 22 22)"
          />
        )}
      </Svg>
    </Animated.View>
  );
});

/**
 * One line of the goal bar (words, then amount or icon) in one of its three inks. Every word and the amount is its own
 * Text, so the track copy can report where each one sits and the seam can snap to a word edge (G88). The words are one row
 * that shrinks and clips (the last word ellipsizes first); the amount sits outside it and never shrinks, so on a 320 pt
 * phone the payoff word is what gives way, never the amount (C105).
 */
function GoalLine({
  label,
  amount,
  icon,
  tone,
  onSpans,
  onAmount,
}: {
  label: string;
  amount: string;
  icon?: React.ReactNode;
  tone: 'track' | 'fill' | 'ready';
  onSpans?: (label: string, spans: GoalSpan[]) => void;
  onAmount?: (span: GoalSpan) => void;
}) {
  const color = tone === 'track' ? GOAL_BAR.onTrack : tone === 'fill' ? GOAL_BAR.onFill : '#fff';
  const report = (e: { nativeEvent: { layout: { x: number; width: number } } }) => onAmount?.({ x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width });
  return (
    <View style={styles.goalLine} pointerEvents="none">
      <GoalWords label={label} tone={tone} onSpans={onSpans} />
      <View style={styles.goalSpacer} />
      {icon ? (
        <View onLayout={onAmount ? report : undefined} style={[styles.goalAmtBox, { zIndex: 1 }]}>
          {icon}
        </View>
      ) : (
        <Text onLayout={onAmount ? report : undefined} style={[styles.goalAmt, { color }]} numberOfLines={1} maxFontSizeMultiplier={GOAL_FONT_MAX_SCALE}>
          {amount}
        </Text>
      )}
      {/* D532: every bar state opens the task list: a chevron in the right padding says so (the padding is GOAL_PAD wide, so the amount keeps its room) */}
      <Text style={[styles.goalChevron, { color }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {GOAL_CHEVRON}
      </Text>
    </View>
  );
}

/**
 * The goal line's words: memoised on primitives (label, tone and a stable `onSpans`), so the cash ticks that rewrite the
 * amount never reconcile them (C104). Spans are reported in the line's coordinates (the row starts GOAL_PAD in).
 */
const GoalWords = memo(function GoalWords({
  label,
  tone,
  onSpans,
}: {
  label: string;
  tone: 'track' | 'fill' | 'ready';
  onSpans?: (label: string, spans: GoalSpan[]) => void;
}) {
  const color = tone === 'track' ? GOAL_BAR.onTrack : tone === 'fill' ? GOAL_BAR.onFill : '#fff';
  const words = goalWords(label);
  const seen = useRef<(GoalSpan | undefined)[]>([]);
  const report = (i: number, x: number, w: number) => {
    const prev = seen.current[i];
    if (prev && prev.x === x && prev.w === w) return;
    seen.current[i] = { x, w };
    const all = seen.current.slice(0, words.length);
    if (onSpans && all.length === words.length && all.every(Boolean)) onSpans(label, all as GoalSpan[]);
  };
  return (
    <View style={styles.goalWords}>
      {words.map((w, i) => (
        <Text
          key={`${i}:${w}`}
          onLayout={onSpans ? (e) => report(i, GOAL_PAD + e.nativeEvent.layout.x, e.nativeEvent.layout.width) : undefined}
          style={[styles.goalLabel, i === words.length - 1 && styles.goalLabelLast, { color }]}
          numberOfLines={1}
          maxFontSizeMultiplier={GOAL_FONT_MAX_SCALE}
        >
          {w}
        </Text>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  hud: {
    position: 'relative',
    zIndex: Z.hud,
    backgroundColor: C.tomato,
    paddingHorizontal: HUD_PAD,
    paddingBottom: HUD_STACK.padBottom,
    paddingTop: 6,
    gap: HUD_STACK.gap,
  },
  // the row is at least HUD_ROW_H tall: 4 pt of room above and below a 40 pt button for its hitSlop (tap-targets.ts)
  hudTop: { flexDirection: 'row', alignItems: 'center', gap: HUD_GAP, minHeight: HUD_ROW_H },
  hudIcon: {
    width: HUD_ICON,
    height: HUD_ICON,
    borderRadius: HUD_ICON / 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', left: 0, top: 0 },
  // U5: the goal button is 44 pt tall round its 30 pt bar; the row's negative margin takes the 7 pt either side back, so the HUD is no taller
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: -GOAL_TAP_ROOM },
  goalTap: { flex: 1, height: GOAL_TAP_H, justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.cheese,
    borderWidth: 2,
    borderColor: C.tomato,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  giftDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.cheese,
    borderWidth: 2,
    borderColor: C.tomato,
  },
  badgeText: { fontFamily: F.bold, fontSize: 10, color: C.ink },
  cashPill: { flex: 1, alignItems: 'center' },
  cash: { fontFamily: F.bold, fontSize: 34, color: '#fff', textShadowColor: C.tomatoDark, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  boostTail: { color: '#2E7D3E', backgroundColor: '#FFF4E0', fontFamily: F.bold },
  perSec: { fontFamily: F.semi, fontSize: 13, color: '#FFE7C2' },
  goal: {
    height: GOAL_BAR_H,
    alignSelf: 'stretch',
    borderRadius: 15,
    backgroundColor: GOAL_BAR.track,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: GOAL_BAR.border,
    borderColor: 'rgba(0,0,0,0.15)',
  },
  goalReady: { borderColor: '#fff', backgroundColor: C.basil },
  // D544: the tick badge sits on the bar's top-right corner, mostly above it, so it never covers the amount ("$800 / $800") or the "Ch N" words
  goalTick: {
    position: 'absolute',
    right: 2,
    top: -10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.basil,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTickMark: { fontFamily: F.bold, fontSize: 14, lineHeight: 16, color: '#fff' },
  // D541: the chapter's ribbon hangs under the bar, over the shop tabs, for a moment: it takes no room and no taps
  ribbon: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '100%',
    marginTop: -4,
    zIndex: 5,
    alignItems: 'center',
    backgroundColor: C.basil,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#fff',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  ribbonText: { fontFamily: F.bold, fontSize: 15, color: '#fff' },
  goalFlash: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.7)' },
  goalFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: GOAL_BAR.fill },
  // two-tone label (D297): dark ink over the track, a cream copy clipped to the fill's width
  goalClip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  goalClipLine: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  // each word is its own Text so the seam can snap to a word edge (G88); the last one shrinks and truncates
  goalLine: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GOAL_PAD },
  goalWords: { flexDirection: 'row', alignItems: 'center', ...GOAL_LAYOUT.words },
  goalSpacer: { flexGrow: 1, flexShrink: 0, minWidth: GOAL_GAP },
  goalLabel: { fontFamily: F.bold, fontSize: 14, marginRight: 4, flexShrink: 0 },
  goalLabelLast: { flexShrink: 1 },
  goalAmt: { fontFamily: F.bold, fontSize: 13, ...GOAL_LAYOUT.amount },
  goalChevron: { position: 'absolute', right: 6, top: 0, bottom: 0, fontFamily: F.bold, fontSize: 18, lineHeight: 26, textAlignVertical: 'center' },
  goalAmtBox: { ...GOAL_LAYOUT.amount },
});
