// U38: the shop report is read once a second by the scene and by the shop's ears; they share one read, and the ears listen only while the game screen has focus.
import type { NeighborhoodId } from '../content/types';
import type { GameState } from '../engine/state';
import { reportView, type ReportView } from '../engine/features/service';

/** One `reportView` per shop per wall-clock second (`nowMs` is the game tick's `tickAt`, which both callers pass and the view is read at). */
export class ReportViewCache {
  private sec = -1;
  private id: NeighborhoodId | '' = '';
  private view: ReportView | null = null;
  private city = '';
  private played = 0;
  constructor(private readonly read: typeof reportView = reportView) {}
  /** The cached view while the second, the shop and the game has not been replaced (another city, or less play time) are the same; else a fresh read. */
  get(g: GameState, id: NeighborhoodId, nowMs: number): ReportView {
    const sec = Math.floor(nowMs / 1000);
    if (this.view && this.sec === sec && this.id === id && this.city === g.city && g.playSeconds >= this.played) {
      this.played = g.playSeconds;
      return this.view;
    }
    this.sec = sec;
    this.id = id;
    this.city = g.city;
    this.played = g.playSeconds;
    this.view = this.read(g, id, nowMs);
    return this.view;
  }
  reset() {
    this.sec = -1;
    this.view = null;
    this.city = '';
  }
}

/** The one cache the director and the storefront scene both read through. */
export const sharedReportView = new ReportViewCache();

/** The shop's ears listen only with the save in, no scene or popup, Sound on, the app in front, and the game screen (not the City or the Scrapbook) in focus. */
export function earsListening(s: {
  loaded: boolean;
  playing: boolean;
  offline: boolean;
  sound: boolean;
  appActive: boolean;
  focused: boolean;
  live: boolean;
}): boolean {
  return s.loaded && !s.playing && !s.offline && s.sound && s.appActive && s.focused && s.live;
}
