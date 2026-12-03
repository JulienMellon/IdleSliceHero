// Audio event bus: the store and components say *what happened*; the director decides what it sounds like.
// Pure TS (no expo-audio) so the store stays testable in Node.
import { createBus } from '../lib/bus';
import type { NeighborhoodId } from '../content/types';
import type { Purchase, StingKind } from './logic';

export type AudioEvent =
  | { type: 'tap' }
  | { type: 'full' }
  | { type: 'rush' }
  | { type: 'cash' }
  | { type: 'buy'; what: Purchase; sting: StingKind | null; vehicle?: number; hood?: NeighborhoodId }
  | { type: 'refused' }
  | { type: 'click' }
  | { type: 'bubble' }
  | { type: 'perk' }
  | { type: 'offline-open' }
  | { type: 'collect'; size: 0 | 1 | 2 }
  | { type: 'scene-panel'; sceneId: string; panel: number }
  | { type: 'scene-skip' };

// `safe`: audio must never break gameplay, so a listener that throws is swallowed.
const bus = createBus<AudioEvent>({ safe: true });

export const emitAudio = bus.emit;
export const onAudio = bus.on;
