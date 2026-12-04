// Whether the attack banner is open in full (not collapsed to its badge), for the screen. The flag itself lives with the store, which reads it
// (store/banner-open.ts); the banner's open time is here.
export { getBannerOpen, setBannerOpen, useBannerOpen } from '../../store/banner-open';

/** The banner shows in full for this long when an attack first appears (ms), then collapses to a badge; a tap on the badge opens it again. */
export const BANNER_OPEN_MS = 10_000;
