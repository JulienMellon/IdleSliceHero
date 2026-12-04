// Whether the attack banner is open in full (not collapsed to its badge): the golden pizza waits while it is (G95), so it never covers the
// banner's words or its Defend button, and an order offer's wait holds behind it (engine/monetization.ts `offerWaits`). A tiny external store,
// so the banner, the screen and the game store share it without props. The banner's own timing (BANNER_OPEN_MS) is in components/endgame/banner-state.ts.
import { createFlag } from '../lib/flag';

const open = createFlag(false);

export const setBannerOpen = (next: boolean): void => open.set(next);
export const getBannerOpen = (): boolean => open.get();
export const useBannerOpen = (): boolean => open.useValue();
