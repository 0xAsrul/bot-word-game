// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The forge tray the player steers along the bottom of the field. */
export const TRAY = {
  width: 150,
  height: 26,
  speed: 640,
  y: 640,
};

/** A falling letter tile. */
export const TILE = {
  size: 46,
  speed: 190,
  speedPerLevel: 26,
  speedJitter: 60,
  interval: 0.7,
  intervalScale: 0.9,
  minInterval: 0.35,
};

/** Sparks are the player's lives: a wrong letter costs one. */
export const SPARKS = 3;

/** Seconds on the clock when a game starts; a forged word adds TIME_BONUS_WORD. */
export const TIME_START = 90;
export const TIME_BONUS_WORD = 5;
export const TIME_BONUS_STAR = 3;

/** A star tile's points; a forged word pays WORD_POINTS times its length times the chain. */
export const STAR_POINTS = 25;
export const WORD_POINTS = 10;

/** Words forged per level; fall speed and spawn rate stop growing at the last level. */
export const LEVEL = { wordsPerLevel: 2, max: 8 };

/** How many falling tiles can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** Chance a spawned tile carries the next letter the word needs (the rest are decoys). */
export const NEEDED_CHANCE = 0.55;
/** Chance a spawned tile is a golden star tile instead of a letter. */
export const STAR_CHANCE = 0.05;

export const PALETTE = {
  backdrop: '#14100c',
  sky: '#1e1812',
  ground: '#2a2118',
  tray: '#e8a33d',
  trayEdge: '#f7c95c',
  tile: '#4a6fa5',
  tileEdge: '#7ba0d4',
  star: '#ffd94d',
  starEdge: '#fff0a8',
  panel: '#241c13',
  panelEdge: '#4a3a22',
  text: '#f5efe4',
  muted: '#b8a88f',
  accent: '#f2c94c',
  good: '#7dd87d',
  bad: '#e5534b',
  slot: '#3a2f1e',
  slotFilled: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall-forge.best';
