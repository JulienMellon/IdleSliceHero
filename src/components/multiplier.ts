// One way to write a multiplier on screen (v5.26): a whole value reads "×2" (never "×2.0"); a fractional one reads as a percent bonus, "+50%" for ×1.5.
// Pure: unit-tested in node. The event banner, the franchise screen, the shift and menu sheets and the drawer's Expand card all use it.

/** The multiplier as the player reads it: "×1", "×2", "×10", "+50%" (×1.5), "+125%" (×2.25), "-20%" (×0.8). Rounded to 1% first, so 1.999 reads "×2". */
export function multiplierText(m: number): string {
  if (!Number.isFinite(m)) return '×1';
  const r = Math.round(m * 100) / 100;
  if (Number.isInteger(r)) return `×${r}`;
  const pct = Math.round((r - 1) * 100);
  return pct > 0 ? `+${pct}%` : `${pct}%`;
}
