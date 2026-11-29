// The one multiplier formatter (v5.26): ×2 and up read a whole "×N", below it a percent; a pair or list shares one unit.
import { multiplierList, multiplierPair, multiplierText } from '../multiplier';
import { times } from '../franchise/franchise-model';
import { payTag, shiftRows } from '../layers/shifts/shift-model';
import { effectLine } from '../layers/menu/menu-model';
import { eventBannerView } from '../endgame/event-model';

describe('multiplierText', () => {
  test.each([
    [1, '×1'],
    [1.5, '+50%'],
    [1.25, '+25%'],
    [2, '×2'],
    [2.25, '×2'],
    [10, '×10'],
    [341.9, '×342'],
    [2.0001, '×2'],
    [1.999, '×2'],
    [0.8, '\u221220%'],
    [0.6, '\u221240%'],
  ])('%s reads %s', (m, text) => {
    expect(multiplierText(m)).toBe(text);
  });
  test('never a decimal point', () => {
    for (let m = 0.5; m <= 400; m += 0.37) expect(multiplierText(m)).not.toMatch(/\./);
  });
});

describe('multiplierPair / multiplierList: one unit on every side (C223, T153)', () => {
  test('a whole pair', () => {
    expect(multiplierPair(1, 342)).toEqual(['×1', '×342']);
    expect(multiplierPair(2, 3)).toEqual(['×2', '×3']);
  });
  test('a mixed pair takes the whole form once either side reaches ×2, never "×2 → +130%"', () => {
    expect(multiplierPair(1.5, 2.3)).toEqual(['×2', '×2']);
    expect(multiplierPair(1, 2.3)).toEqual(['×1', '×2']);
    expect(multiplierPair(1.3, 1.5)).toEqual(['+30%', '+50%']);
    expect(multiplierPair(1, 1.5)).toEqual(['+0%', '+50%']);
  });
  test('a list', () => {
    expect(multiplierList([1.12, 0.96, 1.14])).toEqual(['+12%', '\u22124%', '+14%']);
    expect(multiplierList([1.2, 2])).toEqual(['×1', '×2']);
  });
});

describe('every screen uses it', () => {
  test('franchise, shift and menu lines', () => {
    expect(times(1)).toBe('×1');
    expect(times(2.3)).toBe('×2');
    expect(payTag(2)).toBe('×2');
    expect(payTag(1.25)).toBe('+25%');
    expect(payTag(1)).toBe('');
    expect(shiftRows('day', [{ id: 'day', demand: 1.2, value: 1.5 }])[0].effect).toBe('demand +20% · pays +50%');
    expect(shiftRows('day', [{ id: 'day', demand: 1.2, value: 2 }])[0].effect).toBe('demand ×1 · pays ×2');
    expect(effectLine({ valueMult: 1.4, prepRate: 1, ovenRate: 1.2 })).toBe('Pays +40% · Prep +0% · Oven +20%');
  });
  test('the event banner', () => {
    const def = { id: 'friday', fromHour: 17, toHour: 22, mult: 1.5 };
    const b = eventBannerView({ active: true, seconds: 600, def } as unknown as Parameters<typeof eventBannerView>[0]);
    expect(b?.mult).toBe('+50%');
  });
});
