import { listMaxHeight, sheetMaxHeight } from '../sheet-height';

const ISLAND = { top: 59, bottom: 34 };

describe('sheetMaxHeight', () => {
  it('keeps a centred card clear of the Dynamic Island on a 852 pt phone', () => {
    const h = sheetMaxHeight(852, ISLAND);
    const top = (852 - h) / 2;
    expect(top).toBeGreaterThanOrEqual(ISLAND.top);
    expect(top).toBeGreaterThanOrEqual(ISLAND.bottom);
    // the old '88%' reached 51 pt from the top, under the 59 pt island
    expect((852 - 0.88 * 852) / 2).toBeLessThan(ISLAND.top);
  });
  it('is the window minus the margins on a 0 inset screen (the web shots)', () => {
    expect(sheetMaxHeight(800, { top: 0, bottom: 0 })).toBe(768);
  });
  it('never goes negative', () => {
    expect(sheetMaxHeight(40, ISLAND)).toBe(0);
  });
});

describe('listMaxHeight', () => {
  it('is the franchise list' + "'" + 's 360 pt on a 852 pt phone', () => {
    expect(listMaxHeight(852, ISLAND)).toBe(360);
  });
  it('shrinks on a short screen instead of pushing the buttons off', () => {
    expect(listMaxHeight(667, { top: 20, bottom: 0 })).toBeLessThan(360);
  });
});
