// Pure game logic: no React, no storage. Everything here is unit-testable.
//
// Every neighborhood has its own pizzeria. Each pizzeria is a pipeline:
//   Prep → Ovens → Counter → customers (delivery drivers + walk-ins at the tables)
// and sells pizzas at the rate of its slowest stage. City income is the sum of all pizzerias.
//
// This file is the barrel (R2): the code lives in the modules below, and every caller still imports it from `engine/game`.
// The dependency direction is state ← economy ← purchases / offline / hints; migrate and story depend on state and economy.
export * from './state';
export * from './migrate';
export * from './economy';
export * from './purchases';
export * from './offline';
export * from './hints';
// The story's rules (triggers, the finale waits, the load-time migration) are engine/story.ts (A33); re-exported here for the callers that read them from the game.
export { applyReward, challengeOffered, markSceneSeen, pendingScenes, prerequisites, sceneTriggered } from './story';
