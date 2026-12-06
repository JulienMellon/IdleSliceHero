/// <reference types="jest" />
import {
  BACK_ROW_Y,
  COUNTER_LANE_Y,
  DRIVER_DROP_PT,
  DRIVER_NEAR_X,
  DRIVER_QUEUE_PITCH,
  DRIVER_SPOTS,
  FEET_IN,
  FIGURE_HALF_W,
  FRONT_ROW_Y,
  GROUP_GAP,
  LEDGE_Y,
  PATIO_SEAT,
  PROP_HALF_W,
  PROP_Y,
  QUEUE_PITCH,
  QUEUE_Y,
  QUEUE_SPOTS,
  ROOM_W,
  SEAT,
  SIGN_Y,
  STOOL_Y,
  SIGN_HALF_W,
  TABLE_PITCH,
  TREE_Y,
  VEHICLE_HALF_W,
  layout,
  type Layout,
} from './draw-layout';
import { P } from '../projection';
import { pickAvoid, seatPalette } from '../palette';
import { GUEST_WALK_Y, along } from '../timelines';

import { FOOTPRINTS } from '../../../content/cities/home/fit';
const DRIVER_SLOTS = [2, 2, 3, 3, 4];

/** Every combination of shop size and visible staff the scene can show. */
function* allLayouts(): Generator<[string, Layout]> {
  for (let fp = 0; fp < ROOM_W.length; fp++)
    for (const ovens of [1, 2, 3, 4, 6])
      for (const cooks of [1, 2, 3])
        for (const staff of [1, 2])
          for (const tables of [1, 2, 3, 4, 6, 8])
            for (const plants of [0, 1, 3])
              yield [`fp${fp} o${ovens} c${cooks} s${staff} t${tables} p${plants}`, layout(fp, ovens, cooks, staff, tables, DRIVER_SLOTS[fp], plants)];
}

describe('layout invariants (T1)', () => {
  test('stations sit inside the room, left to right: prep, ovens, counter, door', () => {
    for (const [name, lay] of allLayouts()) {
      const ctx = `${name}: ${JSON.stringify({ prep: lay.prep, cols: lay.ovenCols, counter: lay.counter, door: lay.door })}`;
      expect([ctx, lay.prep.x0 >= lay.L]).toEqual([ctx, true]);
      expect([ctx, lay.ovenCols[0].x0 > lay.prep.x1]).toEqual([ctx, true]);
      expect([ctx, lay.counter.x0 > lay.ovenCols[lay.ovenCols.length - 1].x1]).toEqual([ctx, true]);
      expect([ctx, lay.door.x0 > lay.counter.x0 && lay.door.x1 <= lay.R]).toEqual([ctx, true]);
    }
  });
  test('tables stay in the room and no two chairs overlap', () => {
    for (const [name, lay] of allLayouts()) {
      const chairs = lay.tables.flatMap((t) => [
        { x: t.x - SEAT, y: t.y },
        { x: t.x + SEAT, y: t.y },
      ]);
      for (const c of chairs) expect([name, c.x > lay.L + 10 && c.x < lay.R - 10]).toEqual([name, true]);
      for (let a = 0; a < chairs.length; a++)
        for (let b = a + 1; b < chairs.length; b++) {
          const close = Math.abs(chairs[a].x - chairs[b].x) < 16 && Math.abs(chairs[a].y - chairs[b].y) < 20;
          expect([name, a, b, close]).toEqual([name, a, b, false]);
        }
    }
  });
  test('back-row diners sit right of the prep bench so heads never poke into it', () => {
    for (const [name, lay] of allLayouts())
      for (const t of lay.tables.filter((tb) => tb.y === BACK_ROW_Y)) expect([name, t.x - SEAT > lay.prep.x1]).toEqual([name, true]);
  });
  test('a lone table is the starter, and the front row fills first', () => {
    for (const [name, lay] of allLayouts()) {
      if (lay.tables.length === 1) continue;
      const firstBack = lay.tables.findIndex((t) => t.y === BACK_ROW_Y);
      if (firstBack >= 0) expect([name, lay.tables.slice(0, firstBack).every((t) => t.y === FRONT_ROW_Y)]).toEqual([name, true]);
    }
  });
  test('bakers stand clear of the counter, and only the counter-side one is flagged', () => {
    for (const [name, lay] of allLayouts()) {
      expect(lay.bakers.length).toBeGreaterThanOrEqual(1);
      for (const b of lay.bakers) expect([name, b.x <= lay.counter.x0 - 26]).toEqual([name, true]);
      expect(lay.bakers.filter((b) => b.nearCounter).length).toBe(lay.bakers.length > 1 ? 1 : 0);
    }
  });
});

describe('door lanes (T2)', () => {
  test('guest and driver lanes are ≥ 20 apart and both inside the doorway', () => {
    for (const [name, lay] of allLayouts()) {
      const { guestX, driverX } = lay.door.lanes;
      expect([name, driverX - guestX >= 20]).toEqual([name, true]);
      for (const x of [guestX, driverX]) expect([name, x > lay.door.x0 + 6 && x < lay.door.x1 - 4]).toEqual([name, true]);
    }
  });
});

describe('window bar (T3)', () => {
  test('the ledge and stools never overlap a front-row chair, and stop short of the door', () => {
    let seen = 0;
    for (const [name, lay] of allLayouts()) {
      if (!lay.ledge) continue;
      seen++;
      expect([name, lay.ledge.x1 <= lay.door.x0 - 10]).toEqual([name, true]);
      for (const t of lay.tables.filter((tb) => Math.abs(tb.y - LEDGE_Y) < 20 || Math.abs(tb.y - STOOL_Y) < 20))
        if (t.y < 20) expect([name, t.x + SEAT + 8 <= lay.ledge.x0]).toEqual([name, true]);
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('seat colours (T4)', () => {
  test('diners, companions and walk-ins at neighbouring tables never share a shirt or hair colour', () => {
    for (let shirtBase = 0; shirtBase < 9; shirtBase++)
      for (let hairBase = 0; hairBase < 6; hairBase++)
        for (const n of [2, 4, 6, 8]) {
          const pal = seatPalette(shirtBase, hairBase, 9, 6, n);
          for (let i = 0; i < n; i++) {
            const near = [i - 1, i, i + 1].filter((j) => j >= 0 && j < n);
            if (i + 1 < n) {
              expect(pal.shirt(i)).not.toBe(pal.shirt(i + 1));
              expect(pal.hair(i)).not.toBe(pal.hair(i + 1));
            }
            expect(pal.companionShirt(i)).not.toBe(pal.shirt(i));
            expect(pal.companionHair(i)).not.toBe(pal.hair(i));
            for (let lap = 0; lap < 4; lap++) {
              const ws = pal.walkShirt(i, lap);
              for (const j of near) expect([ws === pal.shirt(j), ws === pal.companionShirt(j)]).toEqual([false, false]);
            }
          }
        }
  });
  test('pickAvoid skips used colours and falls back to the start when all are used', () => {
    expect(pickAvoid(2, 5, [2, 3])).toBe(4);
    expect(pickAvoid(4, 5, [4, 0])).toBe(1);
    expect(pickAvoid(7, 3, [0, 1, 2])).toBe(1);
  });
});

describe('along (T5)', () => {
  const path: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 10],
  ];
  test('clamps to the ends and interpolates by length', () => {
    expect(along(path, -1)).toEqual([0, 0]);
    expect(along(path, 0)).toEqual([0, 0]);
    expect(along(path, 0.5)).toEqual([10, 0]);
    expect(along(path, 0.75)).toEqual([10, 5]);
    expect(along(path, 1)).toEqual([10, 10]);
    expect(along(path, 2)).toEqual([10, 10]);
  });
  test('zero-length segments and single points do not produce NaN', () => {
    const p = along(
      [
        [3, 3],
        [3, 3],
        [3, 3],
      ],
      0.5,
    );
    expect(p).toEqual([3, 3]);
  });
});

describe('walk-ins stay out of the kitchen (G72)', () => {
  test('the lane constant is still the counter lane', () => {
    expect(COUNTER_LANE_Y).toBe(52);
  });
});

describe('back row keeps its columns (C19 / T16)', () => {
  /** What the dining room can hold when the back row starts at the unsnapped x (mirrors layout()'s arithmetic). */
  function capacity(lay: Layout, plants: number) {
    const t0 = lay.L + 44 + (plants >= 1 ? 10 : 0);
    const frontCols = Math.max(1, Math.floor((lay.counter.x1 - 30 - SEAT - t0) / TABLE_PITCH) + 1);
    const b0raw = Math.max(t0 + SEAT, (lay.prep2 ?? lay.prep).x1 + 4 + SEAT);
    const backCols = Math.max(0, Math.floor((lay.counter.x0 - 40 - SEAT - b0raw) / TABLE_PITCH) + 1);
    return frontCols + backCols;
  }
  test('snapping the back row to the seat grid never drops a table the unsnapped row would fit', () => {
    const lost: string[] = [];
    for (let fp = 0; fp < ROOM_W.length; fp++)
      for (const cooks of [1, 2, 3])
        for (const staff of [1, 2])
          for (const ovens of [1, 2, 3, 4, 6])
            for (const plants of [0, 1, 3]) {
              const lay = layout(fp, ovens, cooks, staff, 8, DRIVER_SLOTS[fp], plants);
              const cap = Math.min(8, capacity(lay, plants), FOOTPRINTS[fp].maxTables); // a footprint never shows more tables than its maxTables (the wide tiers plan their rows for that many)
              if (lay.tables.length < cap) lost.push(`fp${fp} o${ovens} c${cooks} s${staff} p${plants}: ${lay.tables.length} < ${cap}`);
            }
    expect(lost.slice(0, 6)).toEqual([]);
  });
});

describe('parked vehicle and curb lane (D282 / D285)', () => {
  test('the parked vehicle clears the spot where walk-ins turn in at the door', () => {
    for (const [name, lay] of allLayouts()) {
      const gap = lay.door.lanes.guestPauseX - (lay.scooter.x + VEHICLE_HALF_W);
      expect([name, gap >= 14]).toEqual([name, true]); // 14 ≈ a walk-in's half width plus a little air
      expect([name, lay.scooter.x - VEHICLE_HALF_W > lay.L]).toEqual([name, true]);
    }
  });
  test('the chalkboard stands clear of the parked vehicle', () => {
    for (const [name, lay] of allLayouts()) {
      const gap = lay.scooter.x - VEHICLE_HALF_W - (lay.sign.x + SIGN_HALF_W);
      expect([name, gap >= 6]).toEqual([name, true]);
      expect([name, lay.sign.x - SIGN_HALF_W > lay.L + 8]).toEqual([name, true]); // right of the pilaster the planter stands in front of
    }
  });
  test('the curb lane sits at y −42, so walk-ins’ feet clear the Prep card on a 375 pt phone too (D408; drivers use −30 … −42)', () => {
    expect(GUEST_WALK_Y).toBe(-42);
  });
});

describe('the sidewalk lane (v5.12: D414, G90, D416)', () => {
  const sx = (x: number, y: number) => P(x, y)[0];
  test('D431: the drivers stand nearest the door (the first at x >= 250), the diners in single file left of them, 22 pt apart, a clear GROUP_GAP between the groups', () => {
    for (const [name, lay] of allLayouts()) {
      expect([name, lay.queue.length <= QUEUE_SPOTS]).toEqual([name, true]);
      expect([name, sx(...lay.driverQueue[0]) >= DRIVER_NEAR_X]).toEqual([name, true]);
      const pilasterRight = sx(lay.L + 8, 0);
      const lastDriver = sx(...lay.driverQueue[DRIVER_SPOTS - 1]);
      for (let i = 0; i < lay.queue.length; i++) {
        const x = sx(...lay.queue[i]);
        expect([name, i, x < lastDriver, x - FIGURE_HALF_W >= pilasterRight]).toEqual([name, i, true, true]);
        if (i) expect(sx(...lay.queue[i - 1]) - x).toBeCloseTo(QUEUE_PITCH, 5);
      }
      // the first diner always keeps GROUP_GAP from the last driver (the spots are the same however many fit); the pill hangs there when none does
      expect(sx(...lay.driverQueue[DRIVER_SPOTS - 1]) - sx(...lay.queueTag)).toBeGreaterThanOrEqual(GROUP_GAP - 1e-6);
      if (lay.queue.length) expect([name, lay.queue[0][0] < lay.door.x0 - 14]).toEqual([name, true]); // clear of the mat and the pause spot
    }
  });
  test('D430: three driver spots, always, 30 pt apart on screen, each at its own height (0 / 6 / 3 pt), feet 7 pt or more in front of the shop front', () => {
    expect(DRIVER_SPOTS).toBe(3);
    expect(DRIVER_QUEUE_PITCH).toBe(30);
    const sill = P(0, 0)[1];
    for (const [name, lay] of allLayouts()) {
      expect([name, lay.driverQueue.length]).toEqual([name, DRIVER_SPOTS]);
      const feet = lay.driverQueue.map(([x, y]) => P(x, y)[1] - sill);
      lay.driverQueue.forEach(([x, y], j) => {
        expect([name, j, sx(x, y) > 14]).toEqual([name, j, true]);
        if (j) expect(sx(...lay.driverQueue[j - 1]) - sx(x, y)).toBeCloseTo(DRIVER_QUEUE_PITCH, 5);
        expect(feet[j]).toBeCloseTo(FEET_IN + DRIVER_DROP_PT[j], 5);
      });
      const mean = feet.reduce((a, b) => a + b, 0) / feet.length;
      for (const f of feet) expect([name, Math.abs(f - mean) <= 3.5]).toEqual([name, true]);
      expect(Math.min(...feet)).toBeGreaterThanOrEqual(7 - 1e-6);
      feet.forEach((f, j) => j && expect([name, j, Math.abs(f - feet[j - 1]) >= 2.9]).toEqual([name, j, true]));
      // the diners stand on the first row, 7 pt in front of the shop front too
      for (const [x, y] of lay.queue) expect(P(x, y)[1] - sill).toBeCloseTo(FEET_IN, 5);
      expect(QUEUE_Y).toBeLessThan(-4);
      const mid = (sx(...lay.driverQueue[0]) + sx(...lay.driverQueue[DRIVER_SPOTS - 1])) / 2;
      expect(Math.abs(sx(...lay.waitTag) - mid)).toBeLessThan(0.01);
    }
  });
  test('patio sets stand wholly right of the left pilaster (never across the wall line) and left of the diners; none when there is no room', () => {
    for (const [name, lay] of allLayouts()) {
      expect([name, lay.patio.length <= 2]).toEqual([name, true]);
      const pilasterRight = sx(lay.L + 8, 0);
      const nearestFigureLeft = sx(...(lay.queue.length ? lay.queue[lay.queue.length - 1] : lay.driverQueue[DRIVER_SPOTS - 1])) - FIGURE_HALF_W;
      for (const p of lay.patio) {
        const c = sx(p.x, p.y);
        expect([name, c - 30 > pilasterRight, c + 30 < nearestFigureLeft]).toEqual([name, true, true]);
      }
      if (lay.patio.length === 2) expect([name, lay.patio[0].x > lay.patio[1].x]).toEqual([name, true]);
    }
    // the roomier shops still seat a patio table
    const wide = layout(4, 3, 2, 2, 6, 4, 1);
    expect(wide.patio.length).toBeGreaterThanOrEqual(1);
    expect(layout(2, 3, 2, 2, 6, 3, 1).patio.length).toBeGreaterThanOrEqual(1); // the Corner shop kept its set when the lane was re-ordered
  });
  test("the chalkboard and the signature prop both stand clear of the tree, each other, the vehicle and the patio guests' way up to their chairs", () => {
    for (const [name, lay] of allLayouts()) {
      const signC = sx(lay.sign.x, SIGN_Y);
      const propC = sx(lay.prop.x, PROP_Y);
      const treeC = sx(lay.tree.x, TREE_Y);
      expect([name, propC - PROP_HALF_W > treeC + 14 - 4]).toEqual([name, true]);
      expect([name, Math.abs(signC - propC) >= PROP_HALF_W + 16]).toEqual([name, true]);
      const vehicleL = sx(lay.scooter.x, lay.scooter.y) - 25;
      expect([name, signC + 16 <= vehicleL - 3, propC + PROP_HALF_W <= vehicleL - 3]).toEqual([name, true, true]);
      for (const p of lay.patio) {
        const way = sx(p.x + PATIO_SEAT, p.y);
        expect([name, Math.abs(signC - way) >= 16 + 9, Math.abs(propC - way) >= PROP_HALF_W + 9]).toEqual([name, true, true]);
      }
    }
  });
});
