// Whether the attack banner is open in full (not collapsed to its badge), for the screen: the golden pizza waits while it is (G95), so it
// never covers the banner's words or its Defend button. A tiny external store, so the banner and the screen share it without props.
import { createFlag } from '../../lib/flag';

/** The banner shows in full for this long when an attack first appears (ms), then collapses to a badge; a tap on the badge opens it again. */
export const BANNER_OPEN_MS = 10_000;

const open = createFlag(false);

export const setBannerOpen = (next: boolean): void => open.set(next);
export const getBannerOpen = (): boolean => open.get();
export const useBannerOpen = (): boolean => open.useValue();
