/// <reference types="jest" />
// D432: the Suburbs' picket fence was an orphan fragment (rails and pickets floating, cut off at both ends, nothing behind it).
import { PROP_HALF_W } from './draw-layout';
import { CARS, PICKET, VAN_HALF_W, trafficFor, vanOpacity } from '../street-props';
import { RIVAL_SHOP, rivalRect } from '../../layers/rival/rival-model';
import { overlaySpan, rivalPlace } from '../viewport';
import { SCENE_H, sceneFit, sceneFrame, sceneView } from '../projection';

describe('the picket fence (D432)', () => {
  test('it starts and stops: a capped post at each end, the pickets between them, all standing on a bed that is wider than the fence', () => {
    const [p0, p1] = PICKET.posts;
    expect(p0).toBe(-p1); // symmetric
    for (const px of PICKET.pickets) expect([px, px > p0 + PICKET.postW / 2, px < p1 - PICKET.postW / 2]).toEqual([px, true, true]);
    // the posts' outer edges are the fence's width; the bed reaches a little past them
    expect(p1 + PICKET.postW / 2).toBeLessThanOrEqual(PICKET.halfW);
    expect(PICKET.bed.x0).toBeLessThanOrEqual(-(p1 + PICKET.postW / 2));
    expect(PICKET.bed.x1).toBeGreaterThanOrEqual(p1 + PICKET.postW / 2);
    // pickets are evenly spaced, and the gap to each post is the same as between pickets (no half-section hanging off one end)
    const gaps = PICKET.pickets.slice(1).map((px, i) => px - PICKET.pickets[i]);
    expect(new Set(gaps).size).toBe(1);
    expect(PICKET.pickets[0] - (p0 + PICKET.postW / 2)).toBeGreaterThan(0);
    expect(Math.abs(PICKET.pickets[0] - p0) - Math.abs(PICKET.pickets[PICKET.pickets.length - 1] - p1)).toBe(0);
  });
  test("it fits the room layout.ts keeps for a prop (the bike rack's ±33 is the widest) and stays under the 22 pt budget the crowd tests assume", () => {
    expect(PICKET.halfW).toBeLessThanOrEqual(PROP_HALF_W);
    expect(PICKET.height).toBe(22);
  });
});

describe('the front yard (v5.14, D432)', () => {
  test("a lawn strip runs past both end posts and sits behind the fence's foot, deep enough to read as a yard", () => {
    const edge = PICKET.posts[1] + PICKET.postW / 2;
    expect(PICKET.bed.x1 - edge).toBeGreaterThanOrEqual(4);
    expect(-PICKET.bed.x0 - edge).toBeGreaterThanOrEqual(4);
    expect(PICKET.bed.y1 - PICKET.bed.y0).toBeGreaterThanOrEqual(10);
    expect(PICKET.bed.y1).toBeGreaterThan(0); // the fence stands on it (the baseline is y 0)
    expect(PICKET.bed.x1).toBeLessThanOrEqual(PROP_HALF_W - 3);
  });
  test("two shrubs are planted in it: each wholly inside the lawn's x range, its foot on the grass and its top under the pickets' cap", () => {
    expect(PICKET.shrubs).toHaveLength(2);
    for (const b of PICKET.shrubs) {
      expect(b.cx - b.r).toBeGreaterThanOrEqual(PICKET.bed.x0);
      expect(b.cx + b.r).toBeLessThanOrEqual(PICKET.bed.x1);
      expect(b.cy + b.r).toBeLessThanOrEqual(PICKET.bed.y1);
      expect(b.cy + b.r).toBeGreaterThan(PICKET.bed.y0);
      expect(b.cy - b.r).toBeGreaterThanOrEqual(-PICKET.height); // never taller than the fence
    }
    const [a, b] = PICKET.shrubs;
    expect(Math.abs(a.cx - b.cx)).toBeGreaterThanOrEqual(a.r + b.r - 2); // two bushes, not one blob
  });
});

describe('the MegaSlice van (D491)', () => {
  test('it is not on the street until the rival is open, and then it is; the other traffic never changes', () => {
    const closed = trafficFor(CARS, false);
    const open = trafficFor(CARS, true);
    expect(closed.some((c) => c.megaslice)).toBe(false);
    expect(closed.some((c) => c.kind === 'van')).toBe(false);
    expect(open).toHaveLength(CARS.length);
    expect(closed).toHaveLength(CARS.length - 1);
  });
});

describe('the van keeps out of the rival shop (D572)', () => {
  const rect = rivalRect(rivalPlace({ s: 1, ox: 0 }, SCENE_H, null, RIVAL_SHOP));
  test('no part of the van is drawn over the shop, and it is whole well clear of it', () => {
    for (let x = rect.x0 - 200; x <= rect.x1 + 200; x += 2) {
      const over = x + VAN_HALF_W > rect.x0 && x - VAN_HALF_W < rect.x1;
      if (over) expect(vanOpacity(x, rect)).toBe(0);
    }
    expect(vanOpacity(rect.x1 + VAN_HALF_W + 100, rect)).toBe(1);
    expect(vanOpacity(rect.x0 - VAN_HALF_W - 100, rect)).toBe(1);
    expect(vanOpacity((rect.x0 + rect.x1) / 2, rect)).toBe(0);
  });
  test('without the rival shop it is always whole', () => {
    expect(vanOpacity((rect.x0 + rect.x1) / 2, null)).toBe(1);
  });
});

describe('the van gap and the rival shop agree on a scrolled wide shop (T151)', () => {
  // storefront.tsx builds the van's gap from `view.fit` and the overlay span; RivalScene places the shop from `sceneFit(contentW, h, frame)` and the span it reads off SceneViewContext ({ x0, x1 })
  test('at every scroll position the gap is the shop and its slab, and the van is gone over the shop and whole well clear of it', () => {
    for (const fp of [3, 4]) {
      const frame = sceneFrame(fp);
      const v = sceneView(393, 650, frame);
      expect(v.scrolls).toBe(true);
      for (let x = 0; x <= v.maxScroll; x += 20) {
        const span = overlaySpan(v.scrolls, x, 393, v.contentW)!;
        const gap = rivalRect(rivalPlace(v.fit, SCENE_H, span, RIVAL_SHOP)); // the storefront's `rivalBox`
        const ctx = { x0: span.x0, x1: span.x1 }; // `overlayView`
        const shop = rivalRect(rivalPlace(sceneFit(v.contentW, 650, frame), SCENE_H, ctx, RIVAL_SHOP)); // RivalScene's `at`
        expect(gap).toEqual(shop);
        const mid = (shop.x0 + shop.x1) / 2;
        expect(vanOpacity(mid, gap)).toBe(0);
        expect(vanOpacity(shop.x0 - VAN_HALF_W + 1, gap)).toBe(0);
        expect(vanOpacity(shop.x1 + VAN_HALF_W - 1, gap)).toBe(0);
        expect(vanOpacity(shop.x1 + VAN_HALF_W + 100, gap)).toBe(1);
        // the gap is where the player sees the shop: inside the scrolled view, not at the drawing's left edge
        const left = v.fit.ox + shop.x0 * v.fit.s - Math.round(x);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(v.fit.ox + shop.x1 * v.fit.s - Math.round(x)).toBeLessThanOrEqual(393);
      }
    }
  });
});
