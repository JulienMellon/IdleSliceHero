// How tall a centred sheet's card may grow. Pure: unit-tested in node.

/** The air between a sheet's card and the nearest safe edge (pt): the scrim's own padding. */
export const SHEET_EDGE = 16;

/**
 * The card is centred in the window, so the nearer-to-the-edge side is the bigger inset: the card's height is the window's minus twice
 * the bigger inset and twice the margin. It can then never slide under the Dynamic Island (top) or the home indicator (bottom).
 * A 0 inset screen (the web shots) gets the window minus the margin, which the scrim's padding already enforces.
 */
export function sheetMaxHeight(windowHeight: number, insets: { top: number; bottom: number }, margin: number = SHEET_EDGE): number {
  return Math.max(0, windowHeight - 2 * (Math.max(insets.top, insets.bottom) + margin));
}

/** The share of the safe height (window minus both insets) a bottom sheet's scrolling list may take. 0.474 of a 852 pt phone's 759 pt is the 360 pt the franchise list had. */
export const LIST_SHARE = 0.474;

/** A list's `maxHeight`: `share` of the window's height inside the insets. */
export const listMaxHeight = (windowHeight: number, insets: { top: number; bottom: number }, share: number = LIST_SHARE): number =>
  Math.max(0, Math.round((windowHeight - insets.top - insets.bottom) * share));
