// One way to write a multiplier on screen (v5.26): from ×2 up it is a whole "×N" ("×2", "×342", never "×2.0"); below ×2 a fractional value is a percent
// bonus ("+50%" for ×1.5, "−20%" for ×0.8, a real minus sign). A pair or a list that is read together (a from → to arrow, "Pays · Prep · Oven") uses
// one unit for every value, so it never reads "×2 → +130%". No decimal point anywhere. Pure: unit-tested in node.

/** Where the whole "×N" form takes over from the percent form. */
export const WHOLE_FROM = 2;

const whole = (m: number): string => `×${Math.round(m)}`;
const percent = (m: number): string => {
  const pct = Math.round((Math.round(m * 100) / 100 - 1) * 100);
  return pct < 0 ? `−${-pct}%` : `+${pct}%`;
};

/** "×1", "×2", "×342" from ×2 up; "+50%" (×1.5), "−20%" (×0.8) below it; a whole ×1 stays "×1". Rounded to 1% first, so 1.999 reads "×2". */
export function multiplierText(m: number): string {
  if (!Number.isFinite(m)) return '×1';
  const r = Math.round(m * 100) / 100;
  return r >= WHOLE_FROM || Number.isInteger(r) ? whole(r) : percent(r);
}

/** Several multipliers read together, in one unit: all percents while every one is below ×2, else all whole "×N". */
export function multiplierList(values: readonly number[]): string[] {
  const finite = values.map((m) => (Number.isFinite(m) ? m : 1));
  if (finite.some((m) => m >= WHOLE_FROM - 0.005)) return finite.map(whole);
  return finite.map(percent);
}

/** A from → to pair in one unit: ["×1", "×342"], ["+0%", "+50%"]. */
export const multiplierPair = (from: number, to: number): [string, string] => multiplierList([from, to]) as [string, string];
