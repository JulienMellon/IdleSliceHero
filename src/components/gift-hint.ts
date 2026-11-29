// The free gift's hint (v5.25, D588): the first time a gift box stands in the shop this session, a toast says what it is ("A gift box waits in your shop. Tap it!"). Once per launch,
// and never over another toast. Not saved: a returning player knows the box; a new launch can remind them once.
import { t } from '../content/copy';
import { freeGiftReady } from '../engine/features/free-gift';
import { useGame } from '../store/game-store';

/** How long the hint stays up (ms). */
export const GIFT_HINT_MS = 4000;

let shown = false;
let retry: ReturnType<typeof setTimeout> | null = null;

/**
 * Put the hint up once; true when it did. While another toast is up it waits (false) and tries again itself once that toast has cleared (C216), as long as
 * the gift box still waits: the screen only asks when the box appears, so the retry is this module's.
 */
export function showGiftHintOnce(now: number = Date.now()): boolean {
  if (shown) return false;
  const s = useGame.getState();
  if (s.toast && now - s.toast.at < GIFT_HINT_MS) {
    if (retry === null) {
      const wait = s.toast.at + GIFT_HINT_MS - now + 50;
      retry = setTimeout(() => {
        retry = null;
        const g = useGame.getState().game;
        if (freeGiftReady(g, Date.now())) showGiftHintOnce();
      }, wait);
    }
    return false;
  }
  shown = true;
  useGame.setState({ toast: { text: t('gift.hint', {}, s.game.city), at: now } });
  setTimeout(() => {
    if (useGame.getState().toast?.at === now) useGame.setState({ toast: null });
  }, GIFT_HINT_MS);
  return true;
}

/** A test's reset. */
export const resetGiftHint = (): void => {
  shown = false;
  if (retry !== null) clearTimeout(retry);
  retry = null;
};
