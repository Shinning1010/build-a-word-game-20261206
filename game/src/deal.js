// HOLLOW — dealing: which word comes next. Candidates are the lexicon
// filtered by (unused, tier allowed in this hearth, starts with the chain
// letter when there is one, and fully affordable by the pyre — consonants
// AND vowels, so every dealt word is solvable). Candidates are sorted by
// code-unit order of w, then one is drawn with the seeded rng. No other
// randomness exists in the game.

import { LEXICON } from './lexicon.js';
import { canDeal } from './pyre.js';
import { HEARTH_TIERS } from './config.js';

export function candidateWords(s) {
  const tiers = HEARTH_TIERS[s.hearth];
  const chain = s.chainLetter;
  const free = chain !== null;
  const out = [];
  for (const e of LEXICON) {
    if (s.used.includes(e.w)) continue;
    if (!tiers.includes(e.t)) continue;
    if (free && e.w[0] !== chain) continue;
    if (!canDeal(s.pyre, e.w, free)) continue;
    out.push(e);
  }
  out.sort((a, b) => (a.w < b.w ? -1 : a.w > b.w ? 1 : 0));
  return out;
}

export function dealWord(s, rng) {
  const candidates = candidateWords(s);
  if (candidates.length === 0) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}
