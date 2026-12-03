// Whether the shop report's sheet is open: a tiny external store, so the strip (in the scene area) can open the sheet (in the SHEETS slot,
// over the whole screen) without props, and neither repaints the game screen.
import { createFlag } from '../../lib/flag';

const open = createFlag(false);

export const openReport = () => open.set(true);
export const closeReport = () => open.set(false);
export const useReportOpen = (): boolean => open.useValue();
