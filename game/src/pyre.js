// HOLLOW — the pyre: a shared multiset of letters that only ever shrinks.
// Dealing a word burns its consonants (the chain letter's one instance is
// free); a correct vowel fill burns that vowel. A wrong fill burns nothing,
// so a word can never become unsolvable through strikes. Every function here
// is pure: it returns new counts and never mutates its input.

import { LETTERS, VOWELS } from './config.js';

export function isVowel(letter) {
  return VOWELS.includes(letter);
}

// A fresh copy of a literal pool from config.js.
export function makePyre(spec) {
  const pyre = {};
  for (const letter of LETTERS) {
    if (spec[letter] !== undefined) pyre[letter] = spec[letter];
  }
  return pyre;
}

// Letters of a map in code-unit order — the only way this game walks a map.
export function sortedLetters(map) {
  return Object.keys(map).sort();
}

export function left(pyre, letter) {
  return pyre[letter] ?? 0;
}

export function total(pyre) {
  let sum = 0;
  for (const letter of sortedLetters(pyre)) sum += pyre[letter];
  return sum;
}

// What a word needs from the pyre: every letter once, minus the first
// letter's one instance when it is the free chain letter.
export function need(word, freeFirst) {
  const counts = {};
  for (let i = 0; i < word.length; i++) {
    if (i === 0 && freeFirst) continue;
    const c = word[i];
    counts[c] = (counts[c] ?? 0) + 1;
  }
  return counts;
}

// A word is dealable when every letter it needs — consonants AND vowels — is
// still in the pyre, so the word is guaranteed solvable before it is dealt.
export function canDeal(pyre, word, freeFirst) {
  const counts = need(word, freeFirst);
  for (const letter of sortedLetters(counts)) {
    if (left(pyre, letter) < counts[letter]) return false;
  }
  return true;
}

// Burn the consonants of a dealt word (Y counts as a consonant: it is never a
// gap). The free chain letter's instance is skipped; vowels are untouched —
// they burn one by one as they are filled correctly.
export function burnConsonants(pyre, word, freeFirst) {
  const next = { ...pyre };
  for (let i = 0; i < word.length; i++) {
    if (i === 0 && freeFirst) continue;
    const c = word[i];
    if (isVowel(c)) continue;
    next[c] = left(next, c) - 1;
    if (next[c] <= 0) delete next[c];
  }
  return next;
}

// Burn one correctly filled vowel.
export function burnVowel(pyre, vowel) {
  const next = { ...pyre };
  next[vowel] = left(next, vowel) - 1;
  if (next[vowel] <= 0) delete next[vowel];
  return next;
}

// A vowel key is playable while its letter remains — or when the current gap
// is the free chain letter itself, which costs nothing from the pyre.
export function canPlace(pyre, vowel, freeSlot) {
  return freeSlot || left(pyre, vowel) > 0;
}
