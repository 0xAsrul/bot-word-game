// The game's rules and state, with no drawing and no browser in it: the forge tray, the pool
// of falling letter and star tiles, the target word and its chain rule, sparks, the clock, the
// score and the level. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
//
// The twist: letters rain down and the player catches the next letter the word needs, in order.
// Only one needed letter falls at a time: catch it before it lands, or it costs a spark.
// Other letters pass straight through the tray, so the skill is being under the right letter
// at the right moment. Forge the whole word and the next word must start with the last letter
// of the one just forged, so every word chains off the last. A golden star tile pays points
// and seconds; the clock only ever grows by forging words and catching stars.

import {
  FIELD, LEVEL, NEEDED_CHANCE, POOL_SIZE, SPARKS, STAR_CHANCE, STAR_POINTS,
  TIME_BONUS_STAR, TIME_BONUS_WORD, TIME_START, TILE, TRAY, WORD_POINTS,
} from './config.js';
import { pickWord, randomLetter } from './words.js';

export const KIND_LETTER = 0;
export const KIND_STAR = 1;

export const EVENT_CAUGHT = 1;
export const EVENT_WRONG = 2;
export const EVENT_STAR = 4;
export const EVENT_WORD = 8;
export const EVENT_OVER = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const tray = { x: 0, y: TRAY.y, width: TRAY.width, height: TRAY.height };
  const tiles = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    tiles.push({ active: false, kind: KIND_LETTER, letter: 'A', needed: false, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  }
  const state = {
    tray,
    tiles,
    target: '',
    filled: 0,
    score: 0,
    sparks: SPARKS,
    timeLeft: TIME_START,
    chain: 0,
    level: 1,
    wordsDone: 0,
    streak: 0,
    bestStreak: 0,
    /** The last feedback line and what kind it is ('good' | 'bad' | 'info'). */
    message: '',
    messageKind: 'info',
  };

  function nextTarget(startsWith) {
    const picked = pickWord(random, startsWith, state.target);
    state.target = picked.word;
    state.filled = 0;
    return picked.freePick;
  }

  function reset() {
    tray.x = (FIELD.width - tray.width) / 2;
    for (const tile of tiles) tile.active = false;
    state.score = 0;
    state.sparks = SPARKS;
    state.timeLeft = TIME_START;
    state.chain = 0;
    state.level = 1;
    state.wordsDone = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.message = 'Catch the letters in order!';
    state.messageKind = 'info';
    nextTarget(null);
  }

  function freeTile() {
    for (let index = 0; index < tiles.length; index += 1) if (!tiles[index].active) return tiles[index];
    return null;
  }

  /** The letter the word needs next, or '' when the word is already full. */
  function neededLetter() {
    return state.filled < state.target.length ? state.target[state.filled] : '';
  }

  function spawnTile() {
    const tile = freeTile();
    if (tile === null) return;
    tile.active = true;
    tile.width = TILE.size;
    tile.height = TILE.size;
    tile.x = random() * (FIELD.width - tile.width);
    tile.y = -tile.height;
    tile.speed = TILE.speed + TILE.speedPerLevel * (state.level - 1) + random() * TILE.speedJitter;
    if (random() < STAR_CHANCE) {
      tile.kind = KIND_STAR;
      tile.letter = '★';
    } else {
      tile.kind = KIND_LETTER;
      // Only one needed letter falls at a time: it spawns only while none is already falling,
      // so the player always has the full fall to get under it.
      const needed = neededLetter();
      let alreadyFalling = false;
      for (const other of tiles) if (other.active && other.needed) alreadyFalling = true;
      tile.needed = needed !== '' && !alreadyFalling && random() < NEEDED_CHANCE;
      tile.letter = tile.needed ? needed : randomLetter(random);
    }
  }

  function spawnInterval() {
    return Math.max(TILE.minInterval, TILE.interval * TILE.intervalScale ** (state.level - 1));
  }

  function setMessage(text, kind) {
    state.message = text;
    state.messageKind = kind;
  }

  function forgeWord() {
    const length = state.target.length;
    state.chain += 1;
    const points = WORD_POINTS * length * state.chain;
    state.score += points;
    state.wordsDone += 1;
    state.timeLeft += TIME_BONUS_WORD;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.wordsDone / LEVEL.wordsPerLevel));
    const lastLetter = state.target[state.target.length - 1];
    nextTarget(lastLetter);
    return points;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right). With `harmless` set (the
   * title screen's backdrop) tiles fall but nothing is caught and nothing scores.
   */
  function step(dt, direction, harmless) {
    let events = 0;
    tray.x = Math.min(FIELD.width - tray.width, Math.max(0, tray.x + direction * TRAY.speed * dt));
    if (harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnTile();
        state.spawnTimer += spawnInterval();
      }
      for (const tile of tiles) {
        if (!tile.active) continue;
        tile.y += tile.speed * dt;
        if (tile.y > FIELD.groundY) tile.active = false;
      }
      return events;
    }

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return EVENT_OVER;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnTile();
      state.spawnTimer += spawnInterval();
    }

    for (let index = 0; index < tiles.length; index += 1) {
      const tile = tiles[index];
      if (!tile.active) continue;
      tile.y += tile.speed * dt;
      if (tile.y > FIELD.groundY) {
        tile.active = false;
        // The needed letter hit the ground uncaught: that costs a spark. Any other letter
        // landing is nothing at all.
        if (tile.needed) {
          state.sparks -= 1;
          state.streak = 0;
          setMessage(`The ${tile.letter} hit the ground — spark lost!`, 'bad');
          events |= EVENT_WRONG;
          if (state.sparks === 0) {
            events |= EVENT_OVER;
            break;
          }
        }
        continue;
      }
      if (!overlaps(tile, tray)) continue;
      if (tile.kind === KIND_STAR) {
        tile.active = false;
        state.score += STAR_POINTS;
        state.timeLeft += TIME_BONUS_STAR;
        setMessage(`STAR! +${STAR_POINTS} points, +${TIME_BONUS_STAR}s`, 'good');
        events |= EVENT_STAR;
        continue;
      }
      // Any letter that is not the one the word needs passes straight through the tray.
      if (!tile.needed) continue;
      tile.active = false;
      state.filled += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if (state.streak >= 3) state.score += 2;
      setMessage(
        state.streak >= 3
          ? `${tile.letter} locked in! Streak ${state.streak} (+2)`
          : `${tile.letter} locked in!`,
        'good',
      );
      events |= EVENT_CAUGHT;
      if (state.filled >= state.target.length) {
        const forged = state.target;
        const points = forgeWord();
        setMessage(`FORGED ${forged}! +${points} — next word starts with ${forged[forged.length - 1]}!`, 'good');
        events |= EVENT_WORD;
      }
    }
    return events;
  }

  state.spawnTimer = TILE.interval;
  reset();
  return { state, reset, step, neededLetter };
}
