// HOLLOW — the run state and every legal transition. Pure: no DOM, no timers,
// no storage, no clock. The live game drives these functions from input and
// pacing timers; shots.js drives the very same functions from a script, so
// screenshots are real rule outcomes, never hand-made states.
//
// Phases: 'play' (filling a word) -> 'decision' (word resolved; seal or let
// the next word deal itself) -> 'sealed' (pot banked, banner up) -> next word,
// next hearth, or 'done'. A hearth-close or PYRE OUT bank holds its banner in
// 'sealed' for one pacing beat (pending = 'hearth') before the next hearth.

import { PYRES, SPARKS, TRIES, WORDS_PER_HEARTH } from './config.js';
import { createRandom } from './random.js';
import { makePyre, burnVowel, burnConsonants } from './pyre.js';
import { vowelSlots } from './lexicon.js';
import { dealWord } from './deal.js';
import { wordScore, chainMult, ratingFor } from './rules.js';

export function newRun(seed, rng) {
  const s = {
    seed,
    rng: null,
    hearth: 0,
    sparks: SPARKS,
    score: 0,
    pot: 0,
    chainLen: 0,
    chainLetter: null,
    used: [],
    wordsDealt: 0,
    wordsDone: 0,
    longestChain: 0,
    hearthScores: [0, 0, 0],
    hearthResolved: 0,
    pyre: makePyre(PYRES[0]),
    word: null,
    phase: 'play',
    banner: null,
    pending: null,
    history: [],
    helpOpen: false,
    final: null,
  };
  // rng is either a plain random function or a factory (s) => rng, which
  // lets shots.js script the draw while every deal still runs the real rules.
  s.rng = rng === undefined ? createRandom(seed) : rng.length > 0 ? rng(s) : rng;
  dealOrPyreOut(s);
  return s;
}

// ---- dealing ----------------------------------------------------------

function dealOrPyreOut(s) {
  const entry = dealWord(s, s.rng);
  if (entry === null) {
    // PYRE OUT: nothing affordable remains. Bank the chain at its current
    // multiplier and let the banner show for one pacing beat before the
    // next hearth (or the settlement screen).
    if (s.pot > 0) bankPot(s, 'pyreout');
    else s.banner = { kind: 'pyreout', amount: 0, mult: 1 };
    if (s.hearth === 2) {
      finishRun(s);
      return;
    }
    s.phase = 'sealed';
    s.pending = 'hearth';
    return;
  }
  s.used.push(entry.w);
  s.wordsDealt++;
  // Deal burns the word's consonants; the chain letter's instance is free.
  s.pyre = burnConsonants(s.pyre, entry.w, s.chainLetter !== null);
  const slots = vowelSlots(entry.w);
  s.word = {
    w: entry.w,
    h: entry.h,
    slots,
    filled: slots.map(() => null),
    strikes: 0,
    cursor: 0,
    freeFirst: s.chainLetter !== null,
    done: false,
    burned: false,
    flash: null,
  };
  s.banner = null;
  s.phase = 'play';
  if (slots.length === 0) completeWord(s); // no-vowel words pay +20 on sight
}

function nextHearth(s) {
  s.hearth++;
  s.pyre = makePyre(PYRES[s.hearth]);
  s.hearthResolved = 0;
  s.history = [];
  s.word = null;
}

// ---- filling ----------------------------------------------------------

// Fill the current gap with a vowel. Right: lock it green, burn that letter
// from the pyre for good (the free chain letter costs nothing), advance.
// Wrong: one strike, no burn — a word can never be made unsolvable by tries.
export function placeVowel(s, v) {
  if (s.phase !== 'play' || s.word === null || s.word.done) return false;
  const word = s.word;
  const slot = word.slots[word.cursor];
  if (word.w[slot] === v) {
    word.filled[word.cursor] = v;
    const freeSlot = word.freeFirst && slot === 0;
    if (!freeSlot) s.pyre = burnVowel(s.pyre, v);
    word.flash = { slot, v, ok: true };
    word.cursor++;
    if (word.cursor >= word.slots.length) completeWord(s);
    return true;
  }
  word.strikes++;
  word.flash = { slot, v, ok: false };
  if (word.strikes >= TRIES) burnWord(s);
  return false;
}

function completeWord(s) {
  const word = s.word;
  word.done = true;
  const sc = wordScore(word.w, word.strikes);
  s.pot += sc;
  s.chainLen++;
  if (s.chainLen > s.longestChain) s.longestChain = s.chainLen;
  s.chainLetter = word.w[word.w.length - 1];
  s.wordsDone++;
  s.hearthResolved++;
  const noVowels = word.slots.length === 0;
  s.history.push({
    w: word.w,
    score: sc,
    status: noVowels ? 'novowels' : word.strikes === 0 ? 'unburned' : 'done',
  });
  s.phase = 'decision';
  s.banner = {
    kind: noVowels ? 'novowels' : word.strikes === 0 ? 'unburned' : 'solved',
    amount: sc,
    word: word.w,
  };
}

function burnWord(s) {
  const word = s.word;
  word.done = true;
  word.burned = true;
  const lost = s.pot;
  s.pot = 0;
  s.chainLen = 0;
  s.chainLetter = null;
  s.sparks--;
  s.hearthResolved++;
  s.history.push({ w: word.w, score: 0, status: 'burned' });
  s.phase = 'decision';
  s.banner = { kind: 'burn', amount: lost, word: word.w };
}

// ---- sealing and advancing --------------------------------------------

function bankPot(s, kind) {
  const mult = chainMult(s.chainLen);
  const amount = s.pot * mult;
  s.score += amount;
  s.hearthScores[s.hearth] += amount;
  s.banner = { kind, amount, mult };
  s.pot = 0;
  s.chainLen = 0;
  s.chainLetter = null;
}

// Enter / SEAL & BANK: keep the pot at the current multiplier. Only legal
// between words (the decision phase). With an empty pot it just moves on.
export function seal(s) {
  if (s.phase !== 'decision') return;
  if (s.pot > 0) bankPot(s, 'seal');
  s.phase = 'sealed';
}

// The pacing timer (or a shot script) calls this to move the run forward:
// deal the next word, close out a finished hearth, or end the run.
export function continueRun(s) {
  if (s.phase !== 'decision' && s.phase !== 'sealed') return;
  if (s.sparks <= 0) {
    finishRun(s);
    return;
  }
  if (s.pending === 'hearth') {
    // The PYRE OUT banner has had its beat: start the next hearth.
    s.pending = null;
    nextHearth(s);
    dealOrPyreOut(s);
    return;
  }
  if (s.hearthResolved >= WORDS_PER_HEARTH) {
    // A hearth's four words are spent: whatever is still in the pot is
    // banked automatically at its multiplier. The HEARTH BANKED banner
    // gets one pacing beat of its own before the next hearth deals.
    if (s.pot > 0) {
      bankPot(s, 'hearth');
      if (s.hearth === 2) {
        finishRun(s);
        return;
      }
      s.phase = 'sealed';
      s.pending = 'hearth';
      return;
    }
    if (s.hearth === 2) {
      finishRun(s);
      return;
    }
    nextHearth(s);
  }
  dealOrPyreOut(s);
}

function finishRun(s) {
  s.phase = 'done';
  s.word = null;
  s.pending = null;
  s.final = {
    score: s.score,
    rating: ratingFor(s.score),
    longestChain: s.longestChain,
    wordsDone: s.wordsDone,
    wordsDealt: s.wordsDealt,
    sparks: s.sparks,
    endedEarly: s.sparks <= 0, // sparks gone: the fire took the run early
    hearthScores: [...s.hearthScores],
  };
}

// ---- panel ------------------------------------------------------------

export function toggleHelp(s) {
  s.helpOpen = !s.helpOpen;
}

export function closeHelp(s) {
  s.helpOpen = false;
}
