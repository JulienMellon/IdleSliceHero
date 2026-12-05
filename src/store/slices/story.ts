// The story: the title card, the scene that is playing, the scenes' pacing and what the tutorial is told.
import { resolveScene, scenePacesGap } from '../../engine/cutscene-input';
import * as G from '../../engine/story';
import { tutorialAdvance, tutorialNote } from '../../engine/tutorial';
import { analytics, EVENTS } from '../../services';
import type { Helpers, SetStore, GetStore } from '../helpers';
import type { Store } from '../types';

export type StoryKeys = 'lastSceneEndPlay' | 'playing' | 'titleDone' | 'ambientBark' | 'finishTitle' | 'finishScene' | 'replayScene' | 'noteCoach';

export const story = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, StoryKeys> => ({
  lastSceneEndPlay: null,
  playing: null,
  titleDone: false,
  ambientBark: null,

  finishTitle: () => {
    if (get().titleDone) return;
    set({ titleDone: true });
    if (!get().offline) h.queueScene();
  },

  finishScene: () => {
    const p = get().playing;
    if (!p) return;
    if (p.replay) set({ playing: null });
    else {
      const game = tutorialAdvance(G.markSceneSeen(get().game, p.scene));
      analytics.track(EVENTS.sceneSeen, { scene: p.scene.id });
      set({ playing: null, game, lastSceneEndPlay: scenePacesGap(p.scene) ? game.playSeconds : get().lastSceneEndPlay });
    }
    if (!p.replay) void get().save();
    h.queueScene();
  },

  replayScene: (scene) => set({ playing: { scene: resolveScene(scene, get().game.seenScenes), replay: true } }),

  noteCoach: (note) => h.apply((g) => tutorialNote(g, note)),
});
