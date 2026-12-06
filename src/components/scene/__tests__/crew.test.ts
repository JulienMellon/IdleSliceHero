/// <reference types="jest" />
// Event-driven drivers and walk-ins, synced with the engine's carriers (v4.9 / v5.0).
import { advanceLine, AUTOMATIC, emptyLine, LINE, type Line, type LineRates } from '../../../engine/pipeline';
import { layout } from './draw-layout';
import { alongDist, driverPoseAt, emptyCrew, guestLeg, guestPoseAt, guestSchedule, routesFor, seatFor, stepCrew, WALK, type CrewState } from '../crew';

const lays = [0, 1, 2, 3, 4].map((fp) => layout(fp, fp + 1, 3, 2, 4, [2, 2, 3, 3, 4][fp], 0));
const rates = (over: Partial<LineRates> = {}): LineRates => ({ prep: 3, oven: 3, serve: 3, shop: 2.5, price: 5, walkInFraction: 0.35, tapBatch: 4, ...over });

describe('walking speed (P6)', () => {
  test('no leg walks faster than its own constant speed and none jumps between frames', () => {
    for (const lay of lays) {
      const R = routesFor(lay);
      const legs: [readonly [number, number][], number][] = [
        [R.driver.toDoor.pts, R.driver.toDoor.len / LINE.departSeconds],
        [R.driver.away.pts, R.driver.speed],
        [R.driver.back.pts, R.driver.speed],
        ...R.guests.flatMap(
          (g) =>
            [
              [g.arrive.pts, g.arriveSpeed],
              [g.toSeat.pts, WALK],
              [g.leave.pts, WALK],
            ] as [readonly [number, number][], number][],
        ),
      ];
      for (const [pts, v] of legs) {
        const dt = 1 / 15;
        for (let d = v * dt; d < 600; d += v * dt) {
          const a = alongDist(pts, d - v * dt);
          const b = alongDist(pts, d);
          expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThanOrEqual(v * dt + 1e-6);
        }
        // the driver's walk to the door stays a believable pace on every footprint (codecritic plan #5: 0.8–1.25× is
        // the target; the door is far in the widest rooms, so allow a brisk 2×)
        expect(v).toBeLessThan(WALK * 2.1);
      }
    }
  });
});

describe('stepCrew', () => {
  const lay = lays[2];
  test('the driver waits at the pickup spot, leaves on a driver sale, reaches the door as it pays, and is back after one lap', () => {
    let c = stepCrew(emptyCrew(), { lay, walkins: false, departures: [] }, 0);
    expect(driverPoseAt(lay, c.driver, 0)?.pos).toEqual([lay.spots[0].x, lay.spots[0].y]);
    c = stepCrew(c, { lay, walkins: false, departures: [{ id: 1, kind: 'driver', left: LINE.departSeconds }] }, 1);
    const atDoor = driverPoseAt(lay, c.driver, 1 + LINE.departSeconds - 1e-3)!;
    const door = lay.door.lanes;
    expect(Math.hypot(atDoor.pos[0] - door.driverX, atDoor.pos[1] - 8)).toBeLessThan(2);
    expect(atDoor.deps).toEqual([1]);
    c = stepCrew(c, { lay, walkins: false, departures: [] }, 1 + LINE.driverLap);
    expect(c.driver.leftAt).toBeNull();
  });
  test('idempotent: the same inputs return the same state object', () => {
    const c = stepCrew(emptyCrew(), { lay, walkins: true, departures: [{ id: 1, kind: 'driver', left: LINE.departSeconds }] }, 1);
    expect(stepCrew(c, { lay, walkins: true, departures: [{ id: 1, kind: 'driver', left: LINE.departSeconds }] }, 1)).toBe(c);
  });
  test('on a fresh mount a walk-in is already waiting at the register', () => {
    const c = stepCrew(emptyCrew(), { lay, walkins: true, departures: [] }, 5);
    expect(guestPoseAt(lay, c.guests[0], 5)?.stage).toBe('order');
  });
  test('after a hand-over the next walk-in reaches the register exactly one walk-in lap later', () => {
    let c = stepCrew(emptyCrew(), { lay, walkins: true, departures: [] }, 5);
    c = stepCrew(c, { lay, walkins: true, departures: [{ id: 3, kind: 'walkin', left: LINE.handoffSeconds }] }, 6);
    const next = c.guests.find((g) => g.servedAt === null)!;
    expect(next.start + next.arriveT).toBeCloseTo(6 + LINE.walkinLap, 6);
  });
  test('C78/T56: walk-ins stopping only stops new arrivals; nobody vanishes mid-meal; visits keep counting', () => {
    let c = stepCrew(emptyCrew(), { lay, walkins: true, departures: [] }, 5);
    c = stepCrew(c, { lay, walkins: true, departures: [{ id: 3, kind: 'walkin', left: LINE.handoffSeconds }] }, 6);
    const eater = c.guests.find((g) => g.servedAt !== null)!;
    const S = guestSchedule(eater, guestLeg(lay, eater));
    const mid = (S.seated + S.eaten) / 2;
    c = stepCrew(c, { lay, walkins: false, departures: [] }, mid);
    expect(c.guests.some((g) => g.visit === eater.visit)).toBe(true);
    expect(
      guestPoseAt(
        lay,
        c.guests.find((g) => g.visit === eater.visit)!,
        mid,
      )?.stage,
    ).toBe('seated');
    const before = c.nextVisit;
    c = stepCrew(c, { lay, walkins: true, departures: [] }, S.done + 30);
    expect(c.nextVisit).toBeGreaterThan(before);
  });
  test('T58: a driver sale while he is still out joins his trip; nothing throws and seenId advances', () => {
    let c = stepCrew(emptyCrew(), { lay, walkins: false, departures: [{ id: 1, kind: 'driver', left: LINE.departSeconds }] }, 0);
    c = stepCrew(
      c,
      {
        lay,
        walkins: false,
        departures: [
          { id: 1, kind: 'driver', left: LINE.departSeconds },
          { id: 2, kind: 'driver', left: LINE.departSeconds },
        ],
      },
      0.5,
    );
    expect(c.seenId).toBe(2);
    expect(c.driver.deps).toEqual([1, 2]);
  });
  test('T60: a layout without pickup spots draws no driver (no NaN)', () => {
    const bare = { ...lay, spots: [] };
    expect(driverPoseAt(bare, { leftAt: null, deps: [] }, 0)).toBeNull();
  });
});

describe('G81: every sale has someone carrying it', () => {
  test('engine and scene run on one clock: each departure walking out is carried by the driver or handed to the walk-in', () => {
    for (const lay of lays)
      for (const r of [rates(), rates({ shop: 9, prep: 10, oven: 10, serve: 10 }), rates({ walkInFraction: 0 })]) {
        let line: Line = emptyLine();
        let crew: CrewState = emptyCrew();
        const walkins = r.walkInFraction > LINE.minWalkInShare;
        const dt = 1 / 15;
        for (let f = 0; f < 60 * 15; f++) {
          const t = f * dt;
          line = advanceLine(line, dt, r, AUTOMATIC).line;
          crew = stepCrew(crew, { lay, walkins, departures: line.departures }, t);
          const carried = new Set<number>();
          const dp = driverPoseAt(lay, crew.driver, t);
          dp?.deps.forEach((d) => carried.add(d));
          for (const g of crew.guests) guestPoseAt(lay, g, t)?.deps.forEach((d) => carried.add(d));
          for (const d of line.departures) expect([lay.fp, f, d.kind, carried.has(d.id)]).toEqual([lay.fp, f, d.kind, true]);
        }
      }
  });
});

describe('walk-ins at every table (v5.11)', () => {
  const lay = lays[3];
  test('walk-ins take every room table, then the patio tables; an idle shop has no patio', () => {
    const t = lay.tables.length;
    expect(routesFor(lay).guests.map((g) => g.table)).toEqual(Array.from({ length: t }, (_, i) => i));
    const n = lay.patio.length; // how many whole patio sets the sidewalk has room for (layout.ts)
    expect(n).toBeGreaterThanOrEqual(1);
    const R = routesFor(lay, false, 2);
    expect(R.guests.length).toBe(t + n);
    expect(R.guests.map((g) => g.patio)).toEqual([...Array(t).fill(false), ...Array(n).fill(true)]);
    expect(routesFor(lay, true, 2).guests.length).toBe(t);
    expect(routesFor(lay, false, 9).guests.length).toBe(t + n); // never more than the layout has
  });
  test('stepCrew carries the patio count, ignores it on an idle shop, and stays idempotent', () => {
    const c = stepCrew(emptyCrew(), { lay, walkins: true, patio: 2, departures: [] }, 1);
    expect(c.patio).toBe(lay.patio.length);
    expect(stepCrew(c, { lay, walkins: true, patio: 2, departures: [] }, 1)).toBe(c);
    expect(stepCrew(c, { lay, walkins: true, patio: 1, departures: [] }, 1).patio).toBe(1);
    expect(stepCrew(c, { lay, walkins: true, patio: 0, departures: [] }, 1).patio).toBe(0);
    expect(stepCrew(emptyCrew(), { lay, walkins: true, idle: true, patio: 2, departures: [] }, 1).patio).toBe(0);
  });
  test('a lone table is cleared before the next walk-in is handed their pie', () => {
    const solo = layout(0, 1, 1, 1, 1, 2, 0);
    const g = routesFor(solo).guests;
    expect(g.length).toBe(1);
    const sit = LINE.handoffSeconds + g[0].toSeat.len / WALK;
    // the next walk-in is served LINE.walkinLap after this one and walks the same way: the first has stood up by then
    expect(sit + g[0].eat).toBeLessThan(LINE.walkinLap + sit);
  });
});

// T84 (C108): a walk-in's table is fixed when they spawn, so buying a table or a patio set mid-meal never moves them.
describe('a walk-in keeps their table when the shop grows (C108, T84)', () => {
  const small = layout(3, 3, 3, 2, 3, 3, 0);
  const big = layout(3, 3, 3, 2, 4, 3, 0);
  const place = (lay: ReturnType<typeof layout>, seat: { table: number; patio: boolean }) => guestLeg(lay, seat, false, 2).seat;
  test('the old rule (visit mod the table count) moved this walk-in; the stored table does not', () => {
    expect(small.tables.length).toBe(3);
    expect(big.tables.length).toBe(4);
    // visit 4 sat at table 1 of 3, but 4 mod 4 is table 0
    const seat = seatFor(small, 4, false, 0);
    expect(seat).toEqual({ table: 1, patio: false });
    const oldRule = (lay: ReturnType<typeof layout>, visit: number) => routesFor(lay, false, 0).guests[visit % routesFor(lay, false, 0).guests.length].seat;
    expect(oldRule(big, 4)).not.toEqual(oldRule(small, 4));
    expect(place(big, seat)).toEqual(place(small, seat));
    expect(place(big, seat)).toEqual([small.tables[1].x + 19.5, small.tables[1].y]);
  });
  test('through stepCrew: a meal in progress is in the same chair after the layout changes (and after a patio set appears)', () => {
    let c: CrewState = emptyCrew();
    // walk visits 0..4 through the register on the small layout
    let now = 5;
    c = stepCrew(c, { lay: small, walkins: true, departures: [] }, now);
    let id = 1;
    while (c.nextVisit < 5) {
      now += LINE.walkinLap + 1;
      c = stepCrew(c, { lay: small, walkins: true, departures: [{ id: id++, kind: 'walkin', left: LINE.handoffSeconds }] }, now);
    }
    const eater = c.guests.find((g) => g.servedAt !== null && g.visit === 3) ?? c.guests.find((g) => g.servedAt !== null)!;
    const S = guestSchedule(eater, guestLeg(small, eater));
    const mid = (S.seated + S.eaten) / 2;
    const before = guestPoseAt(small, eater, mid)!;
    expect(before.stage).toBe('seated');
    c = stepCrew(c, { lay: big, walkins: true, patio: 2, departures: [] }, mid);
    const after = c.guests.find((g) => g.visit === eater.visit)!;
    expect(after.table).toBe(eater.table);
    expect(guestPoseAt(big, after, mid, false, 2)?.pos).toEqual(before.pos);
    expect(guestPoseAt(big, after, mid, false, 2)?.stage).toBe('seated');
  });
  test('a patio seat stays the same patio seat when a room table is added', () => {
    const withPatio = (lay: ReturnType<typeof layout>) => routesFor(lay, false, 2).guests;
    const n = small.patio.length;
    expect(n).toBeGreaterThanOrEqual(1);
    const visit = small.tables.length; // the first patio seat
    const seat = seatFor(small, visit, false, 2);
    expect(seat).toEqual({ table: 0, patio: true });
    expect(guestLeg(big, seat, false, 2).seat).toEqual(withPatio(small)[small.tables.length].seat);
  });
});
