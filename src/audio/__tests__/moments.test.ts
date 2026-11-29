// Card A6: the splash theme, the renovation and the free gift. Pure rules, and the splash cue through a real mixer on a recording output.
import { MOMENT_SFX, MOMENT_WINDOW_MS, MomentGate, RenoWatch, SPLASH_TAIL_MS, renoTotal, splashStep } from '../moments';
import { CROSSFADE_MS, createMixer, type Catalog } from '../mixer';
import { createSilentOutput, type AudioOutput } from '../output-core';

const CATALOG: Catalog = {
  sfxCount: () => 1,
  music: () => ({ seconds: 90, bpm: 99, beatsPerBar: 3 }),
  sting: () => ({ seconds: 6, downbeatSeconds: 0.6 }),
  story: (id) => (id === 'splash_theme' ? { seconds: 10.019, bpm: 99, payoffSeconds: 7.273 } : { seconds: 4.7 }),
};

function setup(prefs = { music: true, sound: true }) {
  const calls: string[] = [];
  const out: AudioOutput = {
    ...createSilentOutput(),
    play: (id) => void calls.push(`play ${id}`),
    stop: (id, ms = 0) => void calls.push(`stop ${id} ${ms}`),
  };
  const mixer = createMixer({ out, catalog: CATALOG, prefs: () => prefs, random: () => 0.5 });
  mixer.boot({ unlocked: true });
  return { calls, mixer };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(1_000_000);
});
afterEach(() => jest.useRealTimers());

describe('splash theme', () => {
  it('starts once the title card is up with the save in, ends when play starts, and only once', () => {
    expect(splashStep({ loaded: false, titleDone: false }, false)).toBeNull();
    expect(splashStep({ loaded: true, titleDone: false }, false)).toBe('start');
    expect(splashStep({ loaded: true, titleDone: false }, true)).toBeNull();
    expect(splashStep({ loaded: true, titleDone: true }, true)).toBe('end');
    expect(splashStep({ loaded: true, titleDone: true }, false)).toBeNull();
  });

  it('plays on the story bus while the card shows and fades out over the crossfade when play starts', () => {
    const { calls, mixer } = setup();
    mixer.story('splash_theme', true);
    expect(calls).toEqual(['play story:splash_theme']);
    expect(mixer.storyNow?.id).toBe('splash_theme');
    mixer.stopStory(SPLASH_TAIL_MS);
    expect(calls).toContain(`stop story:splash_theme ${SPLASH_TAIL_MS}`);
    expect(mixer.storyNow).toBeNull();
  });

  it('AU90: the director fades the splash out over a tail longer than the crossfade, since the card is up 1.8 to 3 s', () => {
    expect(SPLASH_TAIL_MS).toBeGreaterThan(CROSSFADE_MS * 2);
  });

  describe('AU94: the 5 s tail is tracked, so it can be cut', () => {
    function fadingSplash(prefs = { music: true, sound: true }) {
      const r = setup(prefs);
      r.mixer.story('splash_theme', true);
      r.mixer.stopStory(SPLASH_TAIL_MS);
      r.calls.length = 0;
      return r;
    }

    it('a scene cue fades the tail out in 300 ms instead of letting it ring under the cue', () => {
      const { calls, mixer } = fadingSplash();
      jest.advanceTimersByTime(1000);
      mixer.story('other', true);
      expect(calls).toContain('stop story:splash_theme 300');
      expect(calls).toContain('play story:other');
    });

    it('Music off cuts it in 200 ms', () => {
      const { calls, mixer } = fadingSplash();
      mixer.musicOff();
      expect(calls).toContain('stop story:splash_theme 200');
    });

    it('backgrounding cuts it at once', () => {
      const { calls, mixer } = fadingSplash();
      mixer.setAppActive(false);
      expect(calls).toContain('stop story:splash_theme 0');
    });

    it('a skip cuts it; once the tail is over nothing is left to cut', () => {
      const a = fadingSplash();
      a.mixer.skip(150);
      expect(a.calls).toContain('stop story:splash_theme 150');
      const b = fadingSplash();
      jest.advanceTimersByTime(SPLASH_TAIL_MS + 1);
      b.mixer.musicOff();
      expect(b.calls).toEqual([]);
    });
  });

  it('the tail ends inside the file for both title-card stays (1.8 s seen, 3 s first launch of the day)', () => {
    for (const cardMs of [1800, 3000]) expect(cardMs + SPLASH_TAIL_MS).toBeLessThan(10019);
  });

  it('is silent with Music off', () => {
    const { calls, mixer } = setup({ music: false, sound: true });
    mixer.story('splash_theme', true);
    expect(calls).toEqual([]);
  });
});

describe('renovation and gift sounds', () => {
  it('renovated is the milestone chord with the sparkle on top; the gift is the sparkle alone; all from the bank', () => {
    expect(MOMENT_SFX.renovated.map((v) => v.sfx)).toEqual(['milestone', 'sparkle']);
    expect(MOMENT_SFX.free_gift_claimed.map((v) => v.sfx)).toEqual(['sparkle']);
    expect(MOMENT_SFX.free_gift_claimed.length).toBeLessThan(MOMENT_SFX.renovated.length);
  });

  it('plays through the mixer once per voice', () => {
    const { calls, mixer } = setup();
    for (const v of MOMENT_SFX.renovated) mixer.sfx(v.sfx, { gain: v.gain, jitter: v.jitter });
    expect(calls).toEqual(['play sfx:milestone/0', 'play sfx:sparkle/0']);
  });

  it('AU91: the renovation chord is pitched above the plain milestone, which plays as recorded', () => {
    const rates: number[] = [];
    const out: AudioOutput = { ...createSilentOutput(), play: (id, o) => void (id === 'sfx:milestone/0' && rates.push(o?.rate ?? 1)) };
    const mixer = createMixer({ out, catalog: CATALOG, prefs: () => ({ music: true, sound: true }), random: () => 0.5 });
    mixer.boot({ unlocked: true });
    mixer.sfx('milestone', { jitter: 0 });
    const chord = MOMENT_SFX.renovated[0];
    mixer.sfx(chord.sfx, { gain: chord.gain, jitter: chord.jitter, semis: chord.semis });
    expect(rates[0]).toBe(1);
    expect(rates[1]).toBeCloseTo(Math.pow(2, 4 / 12), 5);
  });

  it('a plain Collect or cash pop inside 300 ms of a moment (either side) is covered; later ones are not', () => {
    const gate = new MomentGate();
    expect(gate.covers(5000)).toBe(false);
    gate.open(10_000);
    expect(gate.covers(10_000 + MOMENT_WINDOW_MS - 1)).toBe(true);
    expect(gate.covers(10_000 - 5)).toBe(true);
    expect(gate.covers(10_000 + MOMENT_WINDOW_MS)).toBe(false);
  });

  it('a renovation is one level added after the save is in; a load or a franchise is not', () => {
    const w = new RenoWatch();
    const lv = (a: number, b = 0) => renoTotal({ downtown: { level: a }, suburbs: { level: b } });
    expect(w.step(false, lv(0))).toBe(false);
    expect(w.step(true, lv(2))).toBe(false); // baseline
    expect(w.step(true, lv(2))).toBe(false);
    expect(w.step(true, lv(3))).toBe(true);
    expect(w.step(true, lv(3, 1))).toBe(true);
    expect(w.step(true, lv(0))).toBe(false); // franchise
    expect(w.step(true, lv(3))).toBe(false); // a jump
    expect(renoTotal(undefined)).toBe(0);
  });
});
