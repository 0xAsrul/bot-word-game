// The screenshot scenes behind ?shot=start|play|forge|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (move
// the tray under the lowest tile carrying the next letter the word needs), so the frame is what
// a short game really looks like and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WORD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_LIMIT_SECONDS = 45;
const END_LIMIT_SECONDS = 300;
/** How far the tray's centre may be from a tile's centre and still count as under it. */
const DEAD_ZONE = 6;

/** Steer toward the falling needed letter; hold still while none is falling. */
function autopilot(state) {
  let target = null;
  for (const tile of state.tiles) {
    if (!tile.active || !tile.needed) continue;
    if (target === null || tile.y > target.y) target = tile;
  }
  if (target === null) return 0;
  const centre = state.tray.x + state.tray.width / 2;
  const wanted = target.x + target.width / 2;
  if (wanted > centre + DEAD_ZONE) return 1;
  if (wanted < centre - DEAD_ZONE) return -1;
  return 0;
}

/**
 * Steer to the far side from the falling needed letter, so it lands uncaught: a careless
 * player, who lets the letters they need hit the ground and runs out of sparks.
 */
function fleePilot(state) {
  let target = null;
  for (const tile of state.tiles) {
    if (!tile.active || !tile.needed) continue;
    target = tile;
  }
  if (target === null) return 0;
  const wanted = target.x + target.width / 2;
  return wanted < FIELD.width / 2 ? 1 : -1;
}

function playSteps(world, pilot, limitSeconds, stop) {
  const steps = Math.floor(limitSeconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = world.step(STEP, pilot(world.state), false);
    if (events & EVENT_OVER) return true;
    if (stop !== undefined && stop(world.state, events)) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, forge or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playSteps(world, autopilot, PLAY_LIMIT_SECONDS, (state) => state.wordsDone >= 1 && state.filled >= 2);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'forge') {
    playSteps(world, autopilot, PLAY_LIMIT_SECONDS, (state, events) => (events & EVENT_WORD) !== 0);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // Forge one word first, so the game-over panel shows a real score, then let the
    // needed letters land until the sparks run out.
    playSteps(world, autopilot, PLAY_LIMIT_SECONDS, (state, events) => (events & EVENT_WORD) !== 0);
    const over = playSteps(world, fleePilot, END_LIMIT_SECONDS);
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
