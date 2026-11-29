// Geometry of the neighbourhoods' sidewalk signature props that needs a budget (D432). Pure, so node tests can check it;
// room.tsx `StreetProp` draws from it.

/**
 * The Suburbs' picket fence (D432): it used to be two rails and nine pickets floating on the sidewalk, cut off at both ends with
 * nothing behind it, which read as a fragment of a fence. It is now a small fenced front-garden bed: a grass-and-soil border under it,
 * a capped post at each end (so the fence visibly starts and stops), and the shrub planted inside.
 */
export const PICKET = {
  halfW: 26,
  height: 22,
  /** The end posts' x (a post is 4 wide, so its outer edge is halfW). */
  posts: [-24, 24] as const,
  postW: 4,
  /** Pickets between the posts. */
  pickets: [-18, -12, -6, 0, 6, 12, 18] as const,
  /**
   * The front lawn the fence stands in (v5.14, D432): a grass strip that runs 4 past each end post and 8 deep behind the fence's foot, so the
   * pickets enclose a yard instead of floating on the paving. x extent and the y range it covers (y down from the baseline).
   */
  bed: { x0: -30, x1: 30, y0: -8, y1: 2.5 },
  /** The shrubs planted in the yard behind the pickets (centre, radius): wholly inside the lawn's x range, their foot on its grass. */
  shrubs: [
    { cx: -15, cy: -11, r: 8 },
    { cx: 14, cy: -10, r: 6.5 },
  ],
} as const;

/** D491: the traffic on the street. The MegaSlice van (`megaslice`) is the rival's: it shows only while the rival shop is open (`rivalOpen`). */
export const trafficFor = <T extends { megaslice?: boolean }>(cars: readonly T[], rivalIsOpen: boolean): T[] => cars.filter((c) => rivalIsOpen || !c.megaslice);

/** `megaslice`: the rival's van (D491): it drives only while the MegaSlice shop is open (`trafficFor`). */
export const CARS: { lane: number; speed: number; offset: number; color: string; kind: 'car' | 'van' | 'taxi'; megaslice?: boolean }[] = [
  { lane: 0, speed: 46, offset: 40, color: '#56CCF2', kind: 'car' as const },
  { lane: 0, speed: 46, offset: 330, color: '#7B2CBF', kind: 'van' as const, megaslice: true },
  { lane: 1, speed: 62, offset: 120, color: '#FFC531', kind: 'taxi' as const },
  { lane: 1, speed: 62, offset: 420, color: '#E8432E', kind: 'car' as const },
];

/** The rival van's half width on screen (a van is 74 long, drawn at 0.86). */
export const VAN_HALF_W = 32;
/** How far (scene units) the van fades in or out beside the rival's shop. */
export const VAN_FADE = 24;

/**
 * D572: the MegaSlice van reads "MEGASLICE" and drives the lane the rival's own sign stands in, so the sign and the van were one word twice, the van behind the sign.
 * `rect` is the rival's shop with its slab (scene units, `rivalRect`), null while it is not open. Returns the van's opacity at its centre `x`: 0 while any of it is over
 * the shop, ramping back over `VAN_FADE` units as it leaves, 1 everywhere else.
 */
export function vanOpacity(x: number, rect: { x0: number; x1: number } | null): number {
  if (!rect) return 1;
  const gap = Math.max(rect.x0 - (x + VAN_HALF_W), x - VAN_HALF_W - rect.x1);
  return Math.max(0, Math.min(1, gap / VAN_FADE));
}
