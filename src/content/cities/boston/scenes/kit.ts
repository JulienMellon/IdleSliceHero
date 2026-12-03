// Compact builders for the Boston scenes (docs/story/BOSTON-SCRIPT.md): a panel is its backdrop, who is on stage, an optional caption and its bubbles.
// They return the same plain `Scene` data as the home pack's files; nothing here runs in the game.
import type { Backdrop, Cast, CastMember, CharacterId, Mood, PanelCue, PropId, ScenePanel } from '../../../types';

export type Who = readonly [CharacterId, Mood];
/** The cast of a panel: none, one or two, left to right (the type is the count rule). */
export type Who2 = readonly [] | readonly [Who] | readonly [Who, Who];
export type Say = readonly [speaker: string, text: string];
export interface Extra {
  prop?: PropId;
  propText?: string;
  cue?: PanelCue;
}

/** One panel. `who` lists the cast left to right (0 to 2: the schema test checks the count); `caption` is the italic narration line, or null. */
export function panel(backdrop: Backdrop, who: Who2, caption: string | null, lines: readonly Say[], extra: Extra = {}): ScenePanel {
  const member = ([id, mood]: Who): CastMember => ({ id, mood });
  const cast: Cast = who.length === 0 ? [] : who.length === 1 ? [member(who[0])] : [member(who[0]), member(who[1])];
  return {
    backdrop,
    cast,
    ...(caption ? { caption } : {}),
    ...extra,
    lines: lines.map(([speaker, text]) => ({ speaker, text })),
  };
}
