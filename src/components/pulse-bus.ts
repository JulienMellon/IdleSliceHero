// Tiny event bus so the scene can tell the HUD "a delivery just paid out" (and launch a coin at it) without
// re-rendering the screen.
import { createBus } from '../lib/bus';

const payout = createBus();
export const onPayout = payout.on;
export const emitPayout = () => payout.emit();

/** A coin leaving the scene at a window point, timed to land on the HUD cash in `ms` (when the engine pays). */
export interface CoinLaunch {
  x: number;
  y: number;
  ms: number;
}
const coin = createBus<CoinLaunch>();
export const onCoin = coin.on;
export const emitCoin = coin.emit;

/** Where coins land: the HUD cash text's centre in window coordinates (measured by the HUD, C81). */
let target = { x: 196, y: 80 };
export const coinTarget = () => target;
export function setCoinTarget(x: number, y: number) {
  target = { x, y };
}

/**
 * The `cheer` pulse (D444): something worth a cheer happened (a streak, a reward): the scene's cooks raise both arms for CHEER_SECONDS.
 * Anyone may `emitCheer()`; the storefront listens and turns it into a flag on the cooks (`cast.ts` `cheer`).
 */
export const CHEER_SECONDS = 1.2;
const cheer = createBus();
export const onCheer = cheer.on;
export const emitCheer = () => cheer.emit();

/** The shop report's pulses (`service-up` when a shop starts tipping, `service-down` when its line goes cold), relayed here so the audio lane hears every pulse from one bus. */
export { onServicePulse, type ServicePulse } from '../engine/features/service';
