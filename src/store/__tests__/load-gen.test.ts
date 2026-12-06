// v5.26 (C207): `loadGen` counts the times a whole game was put in place, so a screen can tell "the game was replaced" from "the game was played".
const mem: { save: string | null } = { save: null };
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => (k.includes('save') ? mem.save : null),
    setItem: async (k: string, v: string) => {
      if (k.includes('save')) mem.save = v;
    },
    removeItem: async (k: string) => {
      if (k.includes('save')) mem.save = null;
    },
  },
}));
jest.mock('../../services', () => ({
  analytics: { track: () => {} },
  EVENTS: {},
  onGrant: () => () => {},
  purchases: { owned: () => [] },
  startServices: async () => {},
}));

import * as G from '../../engine/state';
import { useGame } from '../game-store';

const gen = () => useGame.getState().loadGen;

describe('loadGen', () => {
  const was = process.env.EXPO_PUBLIC_TEST_MODE;
  beforeEach(() => {
    mem.save = null;
  });
  afterEach(() => {
    if (was === undefined) delete process.env.EXPO_PUBLIC_TEST_MODE;
    else process.env.EXPO_PUBLIC_TEST_MODE = was;
  });

  it('a cold load bumps it once; a resume load (the game already loaded) keeps it (C222)', async () => {
    useGame.setState({ loaded: false });
    const before = gen();
    await useGame.getState().load();
    expect(useGame.getState().loaded).toBe(true);
    expect(gen()).toBe(before + 1);
    await useGame.getState().load();
    expect(gen()).toBe(before + 1);
  });

  it('resetGame bumps it once', async () => {
    const before = gen();
    await useGame.getState().resetGame();
    expect(gen()).toBe(before + 1);
  });

  it('testSetGame bumps it once (test mode only)', () => {
    process.env.EXPO_PUBLIC_TEST_MODE = '1';
    const before = gen();
    useGame.getState().testSetGame(G.newGame(Date.now()));
    expect(gen()).toBe(before + 1);
  });

  it('playing does not bump it', () => {
    const before = gen();
    useGame.getState().tick(0.1);
    expect(gen()).toBe(before);
  });
});
