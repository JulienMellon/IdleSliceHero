// The one multiplier formatter (v5.26): whole values read "×n" with no decimal, fractional ones as a percent bonus.
import { multiplierText } from '../multiplier';
import { times } from '../franchise/franchise-model';
import { payTag, shiftRows } from '../layers/shifts/shift-model';
import { effectLine } from '../layers/menu/menu-model';
import { eventBannerView } from '../endgame/event-model';

describe('multiplierText', () => {
  test.each([
    [1, '×1'],
    [1.5, '+50%'],
    [2, '×2'],
    [2.25, '+125%'],
    [10, '×10'],
    [2.0001, '×2'],
    [1.999, '×2'],
    [0.8, '-20%'],
  ])('%s reads %s', (m, text) => {
    expect(multiplierText(m)).toBe(text);
  });
  test('never a trailing .0 or a decimal point', () => {
    for (let m = 1; m <= 12; m += 0.05) expect(multiplierText(m)).not.toMatch(/\./);
  });
});

describe('every screen uses it', () => {
  test('franchise, shift and menu lines', () => {
    expect(times(1)).toBe('×1');
    expect(times(2.3)).toBe('+130%');
    expect(payTag(2)).toBe('×2');
    expect(payTag(1.25)).toBe('+25%');
    expect(payTag(1)).toBe('');
    expect(shiftRows('day', [{ id: 'day', demand: 1.2, value: 2 }])[0].effect).toBe('demand +20% · pays ×2');
    expect(effectLine({ valueMult: 1.4, prepRate: 1, ovenRate: 2 })).toBe('Pays +40% · Prep ×1 · Oven ×2');
  });
  test('the event banner', () => {
    const def = { id: 'friday', fromHour: 17, toHour: 22, mult: 1.5 };
    const b = eventBannerView({ active: true, seconds: 600, def } as unknown as Parameters<typeof eventBannerView>[0]);
    expect(b?.mult).toBe('+50%');
  });
});
