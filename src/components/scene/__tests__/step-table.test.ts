import { STEPS, STEP_BY_ID } from '../ladder';

describe('STEP_BY_ID', () => {
  it('holds each ladder step once, under its own id', () => {
    const ids = STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(STEP_BY_ID).sort()).toEqual([...ids].sort());
    for (const s of STEPS) expect(STEP_BY_ID[s.id]).toBe(s);
  });
});
