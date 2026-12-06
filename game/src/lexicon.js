// HOLLOW — the whole lexicon: three hand-written tiers joined in a fixed
// order (tier 1, then 2, then 3, each already alphabetical). Deal order is
// decided later by sorting candidates, never by this array's order.

import { TIER1 } from './words/tier1.js';
import { TIER2 } from './words/tier2.js';
import { TIER3 } from './words/tier3.js';
import { VOWELS } from './config.js';

export const LEXICON = [...TIER1, ...TIER2, ...TIER3];

// The consonant frame of a word: vowel positions become '_', the rest stay.
export function skeleton(w) {
  return w.split('').map((c) => (VOWELS.includes(c) ? '_' : c)).join('');
}

// Indices of the fillable gaps (A E I O U only; Y never becomes a gap).
export function vowelSlots(w) {
  const slots = [];
  for (let i = 0; i < w.length; i++) {
    if (VOWELS.includes(w[i])) slots.push(i);
  }
  return slots;
}

export function vowelCount(w) {
  return vowelSlots(w).length;
}
