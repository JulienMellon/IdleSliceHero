// The crowd simulation shared by frame.test.ts (the 640 frame) and wide.test.ts (the mirrored plan): a shop run for SECONDS at FPS, with the budgets
// that must hold in every frame of it. Each file builds its own layout and says how its drawing projects; the assertions are the same.
import { buildCast, type CastMember } from '../cast';
import { emptyCrew, stepCrew, type CrewState } from '../crew';
import { advanceLine, AUTOMATIC, emptyLine, type Line, type LineRates } from '../../../engine/pipeline';
import type { Layout } from '../layout';
import { hash32 } from '../looks';
import { seatPalette } from '../palette';
import { P, kAt, type SceneFrame } from '../projection';

const FPS = 15;
const SECONDS = 14;

export function box(c: CastMember, frame: SceneFrame) {
  const [sx, sy] = P(c.props.x, c.props.y, 0, frame);
  const k = kAt(c.props.y) * 1.14;
  const h = (c.props.kind === 'sit' ? 40 : 50) * k;
  return { x0: sx - 11 * k, x1: sx + 11 * k, y0: sy - h, y1: sy };
}
type Box = ReturnType<typeof box>;
const area = (b: Box) => (b.x1 - b.x0) * (b.y1 - b.y0);
export function overlap(a: Box, b: Box) {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? (w * h) / Math.min(area(a), area(b)) : 0;
}

/** Run a shop on `lay` and return the cast of every frame. */
export function simulateCrowd(lay: Layout, fp: number, pace: number): CastMember[][] {
  const shopSeed = 97 * (fp + 3);
  const pal = seatPalette(hash32(shopSeed) % 8, hash32(shopSeed + 9) % 6, 8, 6, lay.tables.length);
  const r: LineRates = { prep: 4 * pace, oven: 4 * pace, serve: 4 * pace, shop: 3 * pace, price: 5, walkInFraction: 0.4, tapBatch: 4 };
  let line: Line = emptyLine();
  let crew: CrewState = emptyCrew();
  const out: CastMember[][] = [];
  for (let f = 0; f < SECONDS * FPS; f++) {
    const clock = f / FPS;
    line = advanceLine(line, 1 / FPS, r, AUTOMATIC).line;
    crew = stepCrew(crew, { lay, walkins: true, departures: line.departures }, clock);
    out.push(buildCast({ lay, shop: { drivers: 12, tables: 40, prep: 120 }, running: true, pace, clock, shopSeed, nIdx: 1, pal, crew }).cast);
  }
  return out;
}

export type CrowdRun = {
  lay: Layout;
  frames: CastMember[][];
  /** the frame the figures' boxes are measured in */
  frame: SceneFrame;
  /** projects a layout point the way this file's drawing does (the doormat corners go through it) */
  project: (x: number, y: number) => [number, number];
};

/** The two crowd budgets both files hold: nobody walks over the crew, nobody stands on the mat, and nobody standing still covers another. Call inside a `describe`. */
export function crowdBudgets(cases: readonly (readonly [number, number])[], run: (fp: number, tables: number) => CrowdRun): void {
  test('nobody walks in front of a baker or cook covering more than 35% of their torso', () => {
    const bad: string[] = [];
    for (const [fp, tables] of cases) {
      const { frames, frame } = run(fp, tables);
      frames.forEach((cast, f) => {
        const crew = cast.filter((c) => c.role === 'baker' || c.role === 'cook').map((c) => ({ c, b: box(c, frame) }));
        const movers = cast.filter((c) => (c.role === 'walkin' && c.props.kind !== 'sit') || c.role === 'driver');
        for (const m of movers)
          for (const cb of crew) {
            const mb = box(m, frame);
            const h = cb.b.y1 - cb.b.y0;
            const torso = { x0: cb.b.x0, x1: cb.b.x1, y0: cb.b.y0 + h * 0.3, y1: cb.b.y0 + h * 0.7 };
            if (mb.y1 > cb.b.y1 && overlap(mb, torso) > 0.35) bad.push(`fp${fp} f${f} ${m.key} over ${cb.c.key}`);
          }
      });
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  test('nobody stands still on the doormat, and people standing still never cover each other', () => {
    for (const [fp, tables] of cases) {
      const { lay, frames, frame, project } = run(fp, tables);
      const c4 = [project(lay.door.x0 + 2, -8), project(lay.door.x1 - 2, -8), project(lay.door.x1 + 1, -22), project(lay.door.x0 - 1, -22)];
      const mat = {
        x0: Math.min(...c4.map((p) => p[0])),
        x1: Math.max(...c4.map((p) => p[0])),
        y0: Math.min(...c4.map((p) => p[1])),
        y1: Math.max(...c4.map((p) => p[1])),
      };
      for (const cast of frames) {
        for (const c of cast) {
          const still = !c.props.step && c.props.kind !== 'sit';
          expect([fp, c.key, still && overlap(box(c, frame), mat) > 0.2]).toEqual([fp, c.key, false]);
        }
        const still = cast.filter((c) => !c.props.step).map((c) => ({ c, b: box(c, frame) }));
        for (const a of still)
          for (const o of still) {
            if (a === o || a.b.y1 <= o.b.y1) continue;
            expect([fp, a.c.key, o.c.key, overlap(a.b, o.b) > 0.3]).toEqual([fp, a.c.key, o.c.key, false]);
          }
      }
    }
  });
}
