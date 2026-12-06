// The layers' HUD chips (HUD_CHIPS slot). Each reads one string off the store, so it repaints when its text changes (once a second at
// most), never on a game tick. A tap opens the layer's info sheet.
import { memo } from 'react';

import { gameDayView } from '../../engine/features/layers/game-day';
import { boatsView } from '../../engine/features/layers/boats';
import { rivalOpen } from '../../engine/features/layers/rival';
import { useGame } from '../../store/game-store';
import { hoodOf } from './city-layers';
import { LayerInfoChip } from './layer-chip';
import { gameDayChipShown, gameDayChipText } from './game-day/gameday-model';
import { auctionStatus, harbourChip } from './boats/boats-model';
import { rivalTagText } from './rival/rival-model';
import { gameNow } from '../../engine/clock';

/** "Game Day 7:42": the countdown to the next game; red during the rush. */
export const GameDayChip = memo(function GameDayChip() {
  const text = useGame((s) => {
    const v = gameDayView(s.game, gameNow());
    const hood = hoodOf(s.game, 'gameDay');
    return hood && gameDayChipShown(v, s.game.active, hood) ? gameDayChipText(v, s.game.city) : '';
  });
  const hot = useGame((s) => gameDayView(s.game, gameNow()).rush);
  return <LayerInfoChip id="gameday-chip" text={text} hot={hot} sheet="gameday" />;
});

/** The harbour's chip: the docked boat's stay, the auction's next raise, or the next boat. */
export const HarbourChip = memo(function HarbourChip() {
  // "sheet|hot|text" in one string, so one selector keeps the three in step
  const key = useGame((s) => {
    const hood = hoodOf(s.game, 'boats');
    const c = hood ? harbourChip(boatsView(s.game, gameNow()), auctionStatus(s.game), s.game.active, s.game.city, hood) : null;
    return c ? `${c.sheet}|${c.hot ? 1 : 0}|${c.text}` : '';
  });
  if (!key) return null;
  const [sheet, hot, ...rest] = key.split('|');
  return <LayerInfoChip id="harbour-chip" text={rest.join('|')} hot={hot === '1'} sheet={sheet as 'boat' | 'auction'} />;
});

/** "-20% sales": the rival's tag, while a MegaSlice shop is open across from the shop on screen. */
export const RivalTag = memo(function RivalTag() {
  // U19: the tag needs only whether the rival is open; rivalView would also price the challenge (a featureMults pass) on every 5 Hz set
  const text = useGame((s) => rivalTagText({ open: rivalOpen(s.game, s.game.active) }));
  return <LayerInfoChip id="rival-tag" text={text} hot sheet="rival" />;
});
