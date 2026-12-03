// Whether a layer's sheet is open: a tiny external store per sheet, so a HUD chip or a scene strip can open the sheet (in the SHEETS slot, over
// the whole screen) without props, and neither repaints the game screen. The three layers of card S2b each make one; this is the only place.
// Kept (a thin wrapper over `createFlag`): its three users and a test read `open`/`close`/`use` better than `set(true)`.
import { createFlag } from '../../../lib/flag';

export interface SheetState {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  /** The hook: true while the sheet is open. */
  use: () => boolean;
  subscribe: (fn: () => void) => () => void;
}

export function createSheetState(): SheetState {
  const flag = createFlag(false);
  return { open: () => flag.set(true), close: () => flag.set(false), isOpen: flag.get, subscribe: flag.subscribe, use: flag.useValue };
}
