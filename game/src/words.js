// The word list this game forges from: plain common English words, 3 to 7 letters, written
// for this game and grouped by first letter, so the chain rule (each new word starts with the
// last letter of the last one) always has a word to pick. No word is borrowed from another game.

export const WORDS_BY_LETTER = {
  A: ['APPLE', 'ANCHOR', 'AMBER', 'ARROW', 'ANGEL', 'ATLAS'],
  B: ['BRAVE', 'BERRY', 'BREAD', 'BRIDGE', 'BLOOM', 'BREEZE'],
  C: ['CLOUD', 'CANDLE', 'CASTLE', 'COMET', 'CORAL', 'CRAFT'],
  D: ['DRAGON', 'DELTA', 'DAISY', 'DESERT', 'DREAM', 'DOLPHIN'],
  E: ['EMBER', 'EAGLE', 'EARTH', 'ECHO', 'ENGINE', 'EAGER'],
  F: ['FLAME', 'FROST', 'FALCON', 'FERN', 'FABLE', 'FOREST'],
  G: ['GRAPE', 'GARDEN', 'GLEAM', 'GIANT', 'GHOST', 'GOLDEN'],
  H: ['HARBOR', 'HONEY', 'HEART', 'HORIZON', 'HAPPY', 'HERO'],
  I: ['ISLAND', 'IVORY', 'INK', 'IRON', 'IMAGE', 'IGLOO'],
  J: ['JUMBO', 'JUNGLE', 'JEWEL', 'JOYFUL', 'JACKET', 'JUMP'],
  K: ['KITE', 'KOALA', 'KINDLE', 'KEEPER', 'KING', 'KNIGHT'],
  L: ['LEMON', 'LADDER', 'LANTERN', 'LEAF', 'LION', 'LAGOON'],
  M: ['MELON', 'MOON', 'MEADOW', 'MARBLE', 'MIRROR', 'MUSIC'],
  N: ['NIGHT', 'NEST', 'NOBLE', 'NORTH', 'NECTAR', 'NEEDLE'],
  O: ['OCEAN', 'ORANGE', 'ORBIT', 'ONYX', 'OLIVE', 'OTTER'],
  P: ['PEARL', 'PLANET', 'PEACH', 'PIANO', 'PIRATE', 'PUMPKIN'],
  Q: ['QUEEN', 'QUIET', 'QUILT', 'QUEST', 'QUICK', 'QUIVER'],
  R: ['RIVER', 'RAINBOW', 'ROCKET', 'RAVEN', 'RIDDLE', 'ROSE'],
  S: ['STORM', 'SUNSET', 'SILVER', 'SONG', 'SAILOR', 'SPARK'],
  T: ['TIGER', 'THUNDER', 'TRAIL', 'TREASURE', 'TURTLE', 'TEMPLE'],
  U: ['UMBER', 'ULTRA', 'UNICORN', 'URBAN', 'UNITY', 'UMBRELLA'],
  V: ['VALLEY', 'VELVET', 'VIOLET', 'VOYAGE', 'VOLCANO', 'VIVID'],
  W: ['WATER', 'WIND', 'WOLF', 'WONDER', 'WHALE', 'WILLOW'],
  X: ['XRAY', 'XENON'],
  Y: ['YELLOW', 'YOUTH', 'YACHT', 'YOGA', 'YARN', 'YEAR'],
  Z: ['ZEBRA', 'ZENITH', 'ZIPPER', 'ZOOM', 'ZEST', 'ZIGZAG'],
};

/** Every word in the list, in one flat array, for a free pick. */
export const ALL_WORDS = Object.values(WORDS_BY_LETTER).flat();

/** Letters weighted the way they turn up in English, for the decoy tiles. */
const LETTER_WEIGHTS = {
  E: 12, T: 9, A: 8, O: 8, I: 7, N: 7, S: 6, H: 6, R: 6, D: 4, L: 4, U: 3,
  C: 3, M: 3, W: 2, F: 2, G: 2, Y: 2, P: 2, B: 2, V: 1, K: 1, J: 1, X: 1, Q: 1, Z: 1,
};
const WEIGHTED_LETTERS = Object.entries(LETTER_WEIGHTS).flatMap(([letter, weight]) => Array(weight).fill(letter));

/**
 * Pick the next word to forge. `startsWith` is the letter the chain rule demands (the last
 * letter of the word just forged); when it holds no word, any word will do and the chain starts
 * over as a free pick. `avoid` is the word just forged, so it never repeats straight away.
 */
export function pickWord(random, startsWith, avoid) {
  let pool = startsWith ? WORDS_BY_LETTER[startsWith] ?? [] : [];
  let freePick = false;
  if (pool.length === 0) {
    pool = ALL_WORDS;
    freePick = true;
  }
  const choices = pool.filter((word) => word !== avoid);
  const word = choices[Math.floor(random() * choices.length)] ?? pool[0];
  return { word, freePick };
}

/** One decoy letter, drawn from English letter frequency. */
export function randomLetter(random) {
  return WEIGHTED_LETTERS[Math.floor(random() * WEIGHTED_LETTERS.length)];
}
