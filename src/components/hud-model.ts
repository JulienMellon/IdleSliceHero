// What the HUD says, as plain data: the subtitle under the cash, the goal bar's words, the badges. Pure, so tests pin the words and the
// game screen can subscribe to these primitives instead of the whole game (a shallow-equal view re-renders the screen only when a value moves).
import { cityOf } from '../content/cities';
import { nextScene, teaserStep } from '../engine/teaser';
import { earningsPerSecond, runsItself } from '../engine/economy';
import { nextStation } from '../engine/purchases';
import type { GameState, Shop } from '../engine/state';
import { pizzas } from '../engine/format';
import { chapterGoal, cityStory, masteryGoal } from './goal-model';
import { citywideText, hudRateText, rewardsHud, TAP_PREP_TEXT } from './rewards-model';

/**
 * The line under the cash. A shop that runs itself (a GM, or all three heads: G106) shows its rate, "$1.27M/s citywide", or the boosted rate
 * while a boost runs (G84: what lineTick really earns; the boost itself is drawn in basil after it). One the player runs shows the next station to
 * tap (prep → oven → counter), or what is cooking when nothing can start.
 */
export function hudSubtitle(shop: Shop, eps: number, mult: number, boosted: boolean): string {
  const runs = runsItself(shop);
  if (runs) return boosted ? hudRateText(eps, mult) : citywideText(eps, mult);
  const line = shop.line;
  switch (nextStation(shop)) {
    case 'counter':
      return `Tap to serve · ${pizzas(line.baked)} baked`;
    case 'oven':
      return `Tap to bake · ${pizzas(line.prepped)} prepped`;
    case 'prep':
      return TAP_PREP_TEXT;
    default:
      return line.oven ? 'Baking…' : line.prep ? 'Prepping…' : line.counter ? 'Serving…' : 'Your heads are on it';
  }
}

/**
 * The game tick's clock, never behind rewards.lastSeen (a claim moves lastSeen up to 200 ms ahead of the next tick); a real rollback
 * (lastSeen well ahead of the tick) is `clockOff`. `sec` is that clock in whole seconds (never behind lastSeen): what the slow snapshot keys on.
 */
export function screenClock(game: GameState, tickAt: number): { now: number; sec: number; clockOff: boolean } {
  const now = Math.max(tickAt, game.rewards.lastSeen);
  return { now, sec: Math.max(Math.floor(now / 1000) * 1000, game.rewards.lastSeen), clockOff: game.rewards.lastSeen - tickAt > 2000 };
}

/** Whether the story has no scene left: a check that reads only `seenScenes`, so it is kept per array (it runs on every store change). */
const STORY_DONE = new WeakMap<readonly string[], boolean>();
const storyDone = (game: GameState): boolean => {
  let done = STORY_DONE.get(game.seenScenes);
  if (done === undefined) STORY_DONE.set(game.seenScenes, (done = nextScene(game) === null));
  return done;
};

/** Everything the HUD reads from the game apart from the cash and the goal, as primitives. */
export interface HudView {
  subtitle: string;
  /** The running boost, "2× 10m", or undefined. */
  boostText: string | undefined;
  /** The total multiplier now (1 with no boost). */
  mult: number;
  /** The task list's badge. */
  badge: number;
  giftDot: boolean;
  /** The calendar is due to open by itself (before the screen's own conditions). */
  autoGift: boolean;
  /** The scrapbook ring's step (0..20), or undefined once the story is told. */
  ring: number | undefined;
  /** Story scenes seen and not yet looked at in the scrapbook. */
  newScenes: number;
}

export function hudView(game: GameState, tickAt: number): HudView {
  const hud = rewardsHud(game, screenClock(game, tickAt).now);
  const boost = hud.boost;
  return {
    subtitle: hudSubtitle(game.shops[game.active], earningsPerSecond(game), hud.mult, !!boost),
    boostText: boost?.text,
    mult: hud.mult,
    badge: hud.badge,
    giftDot: hud.giftDot,
    autoGift: hud.autoGift,
    ring: storyDone(game) ? undefined : teaserStep(game),
    newScenes: Math.max(0, game.seenScenes.length - game.scrapbookViewed),
  };
}

/**
 * The goal bar's data: the chapter's next task, else the mastery stars, else the story count (G116: the active city's own, "Story 0/36" in
 * Boston). `kind` says which; `trophy` asks for the trophy in the amount's place (the story count). The screen adds the tap and the icon.
 */
export interface GoalFields {
  kind: 'chapter' | 'mastery' | 'story';
  label: string;
  short?: string;
  tiny?: string;
  keep?: string;
  text?: string;
  current: number;
  target: number;
  key?: string;
  ready?: boolean;
  trophy?: boolean;
}

export function goalFields(game: GameState, lastSceneEndPlay: number | null): GoalFields {
  const cg = chapterGoal(game, lastSceneEndPlay);
  if (cg) return { kind: 'chapter', ...cg };
  const mg = masteryGoal(game);
  if (mg) return { kind: 'mastery', label: mg.label, short: mg.short, tiny: mg.tiny, text: mg.text, current: mg.current, target: mg.target };
  const story = cityStory(game);
  return {
    kind: 'story',
    label: game.cityComplete ? `${cityOf(game).name} is yours! Franchising soon` : story.label,
    current: story.current,
    target: story.target,
    trophy: true,
  };
}
