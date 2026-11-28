/// <reference types="jest" />
// v5.25 (card U7): every cash or rate the player reads is a whole number. A shop earning $0.6/s reads "$36/min", never "$0.6/s" or "$0/s"; the HUD, the shop tabs and the
// City's pins all go through E8's `rate`. A source scan keeps a screen from formatting a rate on its own.
import * as fs from 'fs';
import * as path from 'path';
import { cashText, rate } from '../../engine/format';
import { boostedRate, citywideText, hudRateText } from '../rewards-model';
import { reportLine } from '../report/report-model';

describe('the HUD at an early-game rate', () => {
  it('reads $0.6/s as a whole number a minute', () => {
    expect(hudRateText(0.6, 1)).toBe('$36/min');
    expect(citywideText(0.6, 1)).toBe('$36/min citywide');
    expect(hudRateText(0.6, 2)).toBe('$1/s'); // 1.2 a second reads as $1, never $1.2
  });

  it('has no decimal point in any early rate, the cash beside it included', () => {
    for (const eps of [0, 0.004, 0.1, 0.6, 0.99, 1, 1.5, 6.4, 12.5, 99.9, 359.5]) {
      for (const mult of [1, 2]) {
        expect(hudRateText(eps, mult)).not.toContain('.');
        expect(citywideText(eps, mult)).not.toContain('.');
      }
      expect(rate(eps)).not.toContain('.');
    }
    for (const cash of [0, 0.6, 3.4, 12.9, 49.99, 999.9]) expect(cashText(cash)).not.toContain('.');
  });

  it('keeps the suffix forms, the one place a decimal point may stay', () => {
    expect(hudRateText(1500, 1)).toBe('$1.5K/s');
    expect(boostedRate(0.6, 2)).toBeCloseTo(1.2);
  });
});

describe('the report strip', () => {
  it('never says Missed 0 during a walk-out (D573): a walk-out is a missed customer', () => {
    const view = { served: 41, missed: 0.3, state: 'tipping' as const };
    expect(reportLine(view)).toBe('Served 41/min · Missed 0/min · Tips up');
    const walk = { ...view, symptoms: { prep: null, ovens: null, counter: null, drivers: null, floor: 'walkout' as const } };
    expect(reportLine(walk)).toBe('Served 41/min · Missed 1/min · Tips up');
    expect(reportLine({ ...walk, missed: 7.4 })).toBe('Served 41/min · Missed 7/min · Tips up');
  });
});

describe('no screen formats a rate itself', () => {
  const root = path.join(__dirname, '..');
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return e.name === '__tests__' || e.name === 'scene' ? [] : files(p);
      return /\.tsx?$/.test(e.name) ? [p] : [];
    });
  const all = [...files(root), ...files(path.join(root, '..', 'app'))];

  it('has no money(...) followed by "/s" or "a second" (use rate())', () => {
    const bad = all.filter((f) => /money\([^()]*(\([^()]*\))?[^()]*\)\}?\s*(\/s\b|a second)/.test(fs.readFileSync(f, 'utf8')));
    expect(bad.map((f) => path.relative(root, f))).toEqual([]);
  });
});
