// HOLLOW — every constant of the game lives here (design brief §2.2 / §2.3).
// Nothing in this file is random or time-dependent: the three pyres are fixed
// literal pools so the difficulty curve and every replay are reproducible.

// Fixed seed: the same version deals the same words in the same order, which
// is what makes the four screenshot scenes repeatable.
export const SEED = 1042;

// The five fillable vowels. Y is never a gap: it stays in the skeleton and is
// burned as a consonant when a word is dealt.
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

// A fixed letter order for every iteration over a pyre or a count map, so no
// code ever walks an object in insertion order.
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const HEARTH_NAMES = ['KINDLING', 'FLARE', 'WILDFIRE'];
// Which lexicon tiers each hearth may deal: H1 only t1, H2 t1+t2, H3 t2+t3.
export const HEARTH_TIERS = [[1], [1, 2], [2, 3]];

export const WORDS_PER_HEARTH = 4; // a run is at most 12 words
export const SPARKS = 3; // lives, global to the run, never reset per hearth
export const TRIES = 3; // wrong fills allowed per word before it burns
export const MULT_CAP = 4; // chain multiplier x1..x4

export const BASE_SCORE = 10; // word base = 10 + 2 * vowel count (12..18)
export const PER_VOWEL = 2;
export const UNBURNED_BONUS = 10; // a word solved with zero wrong fills
export const NO_VOWELS_BONUS = 20; // a word with no A E I O U at all

// Final rating thresholds: <420 ASHWALKER, 420..749 FIREKEEPER, >=750 FLAMEBEARER.
export const RATINGS = [
  { min: 750, name: 'FLAMEBEARER' },
  { min: 420, name: 'FIREKEEPER' },
  { min: 0, name: 'ASHWALKER' },
];

export const WORD_MIN = 4;
export const WORD_MAX = 9;
export const HINT_MAX = 42;

// The shared pyre of each hearth: a fixed multiset of letters. Dealing burns
// consonants, a correct fill burns its vowel, and nothing ever comes back.
export const PYRES = [
  // KINDLING — 15 vowels + 27 consonants = 42
  { A: 3, E: 4, I: 2, O: 3, U: 2, Y: 1, B: 1, C: 1, D: 2, F: 1, G: 1, H: 1, L: 3, M: 1, N: 3, P: 1, R: 4, S: 4, T: 4 },
  // FLARE — 12 vowels + 22 consonants = 34
  { A: 3, E: 3, I: 2, O: 2, U: 1, Y: 1, B: 1, C: 1, D: 1, F: 1, G: 1, H: 1, L: 2, M: 1, N: 2, P: 1, R: 3, S: 3, T: 3, W: 1 },
  // WILDFIRE — 16 vowels + 18 consonants = 34
  { A: 3, E: 4, I: 3, O: 2, U: 2, Y: 2, H: 2, C: 1, D: 1, F: 1, G: 1, L: 1, M: 1, N: 2, P: 1, R: 2, S: 2, T: 2, W: 1 },
];

// Pacing of the live game (never used by scoring or by any state branch).
export const ADVANCE_MS = 3500; // decision window: time to read the banner and choose, not a reflex test
export const SEAL_MS = 1500; // how long the SEALED banner stays before moving on
export const BURN_MS = 2100; // how long a burned word's answer stays on screen

// Human replays climb through seeds deterministically: SEED + playCount * 7919.
export const REPLAY_STRIDE = 7919;

export const BEST_KEY = 'hollow.best';
export const PLAYS_KEY = 'hollow.plays';

// The letters a hearth's pyre actually holds, in fixed code-unit order. The
// HUD bar uses this so it never paints a letter no hearth could ever burn.
export function pyreLetters(h) {
  return Object.keys(PYRES[h]).sort();
}
