// HOLLOW — pure scoring rules. No state mutation here: every function reads
// its arguments and returns a value, so the whole economy is unit-testable.

import { BASE_SCORE, PER_VOWEL, UNBURNED_BONUS, NO_VOWELS_BONUS, MULT_CAP, RATINGS } from './config.js';
import { vowelCount } from './lexicon.js';

// A word's bottom score: 10 + 2 per vowel (12..18), +10 when solved with zero
// wrong fills. A word with no A E I O U at all pays a flat +20 on sight.
export function wordScore(w, strikes) {
  const vc = vowelCount(w);
  if (vc === 0) return NO_VOWELS_BONUS;
  return BASE_SCORE + PER_VOWEL * vc + (strikes === 0 ? UNBURNED_BONUS : 0);
}

// The chain multiplier is the chain length, capped at x4, never below x1.
export function chainMult(chainLen) {
  return Math.min(Math.max(chainLen, 1), MULT_CAP);
}

// The word currently being filled, if any.
export function activeWord(s) {
  return s.phase === 'play' && s.word && !s.word.done ? s.word : null;
}

// The HUD shows the chain's value including the word in play: what you are
// playing for right now. Once the word resolves, projection becomes reality.
export function displayPot(s) {
  const a = activeWord(s);
  return s.pot + (a ? wordScore(a.w, a.strikes) : 0);
}

export function displayMult(s) {
  const a = activeWord(s);
  return chainMult(s.chainLen + (a ? 1 : 0));
}

// What SEAL & BANK would pay at this moment.
export function displayBank(s) {
  return displayPot(s) * displayMult(s);
}

// The letter the next word must start with: while a word is in play it is
// that word's last letter (the chain being forged); otherwise the stored one.
export function chainDisplay(s) {
  const a = activeWord(s);
  if (a) return a.w[a.w.length - 1];
  return s.chainLetter;
}

export function ratingFor(score) {
  for (const r of RATINGS) {
    if (score >= r.min) return r.name;
  }
  return RATINGS[RATINGS.length - 1].name;
}
