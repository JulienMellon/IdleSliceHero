// C216: the gift hint waits out another toast and then puts itself up, once, as long as the box still waits.
jest.mock('@react-native-async-storage/async-storage', () => {
  const mem: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => mem[k] ?? null,
      setItem: async (k: string, v: string) => void (mem[k] = v),
      removeItem: async (k: string) => void delete mem[k],
    },
  };
});

jest.useFakeTimers();

import '../../engine/features';
import * as G from '../../engine/state';
import { gameNow } from '../../engine/clock';
import { useGame } from '../../store/game-store';
import { GIFT_HINT_MS, resetGiftHint, showGiftHintOnce } from '../gift-hint';

const withGift = (ready: boolean): G.GameState => {
  const g = G.newGame(0);
  return { ...g, x: { ...g.x, freeGift: { nextAt: 0, count: 0, ready } } } as G.GameState;
};

describe('the gift hint retries while another toast is up (C216)', () => {
  beforeEach(() => {
    resetGiftHint();
    jest.setSystemTime(1_000_000);
  });
  test('a toast in the way delays it; once that toast has cleared it shows, once', () => {
    useGame.setState({ game: withGift(true), toast: { text: 'Another', at: gameNow() } });
    expect(showGiftHintOnce()).toBe(false);
    expect(useGame.getState().toast?.text).toBe('Another');
    jest.advanceTimersByTime(GIFT_HINT_MS + 100);
    const text = useGame.getState().toast?.text ?? '';
    expect(text).not.toBe('Another');
    expect(text.length).toBeGreaterThan(0);
    expect(showGiftHintOnce()).toBe(false);
  });
  test('a box that is gone by then gets no hint', () => {
    useGame.setState({ game: withGift(true), toast: { text: 'Another', at: gameNow() } });
    expect(showGiftHintOnce()).toBe(false);
    useGame.setState({ game: withGift(false), toast: null });
    jest.advanceTimersByTime(GIFT_HINT_MS + 100);
    expect(useGame.getState().toast).toBeNull();
  });
});
