// Which layer info sheet is open ('gameday', 'boat', 'auction', 'rival') or none: a tiny external store, so a HUD chip (in the goal row) can
// open the sheet (in the SHEETS slot, over the whole screen) without props, and neither repaints the game screen.
import { createFlag } from '../../lib/flag';

export type SheetKind = 'gameday' | 'boat' | 'auction' | 'rival';

const open = createFlag<SheetKind | null>(null);

export const openLayerSheet = (kind: SheetKind) => open.set(kind);
export const closeLayerSheet = () => open.set(null);
export const useLayerSheet = (): SheetKind | null => open.useValue();
