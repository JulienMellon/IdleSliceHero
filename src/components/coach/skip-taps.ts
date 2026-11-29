// The skippable step's tap count (C193, T140): a stray tap outside the lit spot on one step must not count towards the next step's skip. The count belongs to a step key
// (the targets, the words, whether the step skips) and starts over by itself when the key changes: no effect has to run first, so a tap that lands between a step's render
// and its effects cannot skip. Pure: overlay.tsx holds one and asks it on each outside tap.
import { outsideTap } from './overlay-model';

/** What makes one step: a new key is a new step. */
export const stepKeyOf = (idKey: string, text: string, skippable: boolean): string => `${idKey}|${skippable ? 1 : 0}|${text}`;

export interface SkipTaps {
  /** An outside tap on the step `step` at `now` (ms): `skip` is true when it is the second one. */
  tap: (step: string, now: number) => { skip: boolean };
}

export function createSkipTaps(): SkipTaps {
  let on: string | null = null;
  let last: number | null = null;
  return {
    tap(step, now) {
      if (step !== on) {
        on = step;
        last = null;
      }
      const t = outsideTap(last, now);
      last = t.last;
      return { skip: t.skip };
    },
  };
}
