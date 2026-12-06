// Build-time shot planner (not shipped in game/): finds scripted word
// sequences for the screenshot scenes using the REAL deal/pyre/rules
// modules. H1 is fixed by the brief's example run (CANDLE -> EMBER -> RIDGE
// -> ENTER, one strike on EMBER, seal x4 = 344). H2 must bank 296 (a single
// x4 chain of pot 74); H3 must bank 172 (a x3 chain + solo, or two x2 chains).
// Prints the first plans found, with per-word scores and strikes.

import { PYRES } from '../game/src/config.js';
import { makePyre, burnConsonants, burnVowel, canDeal } from '../game/src/pyre.js';
import { candidateWords } from '../game/src/deal.js';
import { wordScore } from '../game/src/rules.js';
import { vowelSlots } from '../game/src/lexicon.js';

function burnWordLetters(pyre, w, free) {
  let p = burnConsonants(pyre, w, free);
  const slots = vowelSlots(w);
  for (let i = 0; i < slots.length; i++) {
    if (free && slots[i] === 0) continue;
    p = burnVowel(p, w[slots[i]]);
  }
  return p;
}

// options for one word: [strikes, score]
function options(w) {
  const slots = vowelSlots(w);
  if (slots.length === 0) return [[0, wordScore(w, 0)]];
  return [[0, wordScore(w, 0)], [1, wordScore(w, 1)]];
}

function mkState(hearth, pyre, chainLetter, used) {
  return { hearth, pyre, chainLetter, used };
}

// ---- H1 verification ----------------------------------------------------
{
  let pyre = makePyre(PYRES[0]);
  let chain = null;
  const used = [];
  let pot = 0;
  const seq = [['CANDLE', 0], ['EMBER', 1], ['RIDGE', 0], ['ENTER', 0]];
  let ok = true;
  for (const [w, strikes] of seq) {
    const s = mkState(0, pyre, chain, used);
    const cand = candidateWords(s).map((e) => e.w);
    if (!cand.includes(w)) { console.log(`H1 FAIL: ${w} not a candidate`); ok = false; break; }
    pyre = burnWordLetters(pyre, w, chain !== null);
    used.push(w);
    pot += wordScore(w, strikes);
    chain = w[w.length - 1];
    console.log(`H1 ${w} strikes=${strikes} pot=${pot}`);
  }
  if (ok) console.log(`H1 seal x4 = ${pot * 4} (want 344)`);
}

// ---- generic chain search ----------------------------------------------
// Find a chain of n words banking exactly `target` when sealed at x(n capped 4).
function findChain(hearth, pyre, chainLetter, used, n, target, strikesAllowed) {
  if (n === 0) return target === 0 ? [] : null;
  const s = mkState(hearth, pyre, chainLetter, used);
  const cand = candidateWords(s);
  for (const e of cand) {
    const free = chainLetter !== null;
    if (!canDeal(pyre, e.w, free)) continue;
    const p2 = burnWordLetters(pyre, e.w, free);
    const used2 = [...used, e.w];
    const chain2 = e.w[e.w.length - 1];
    for (const [strikes, sc] of options(e.w)) {
      if (!strikesAllowed.includes(strikes)) continue;
      if (sc > target) continue;
      const rest = findChain(hearth, p2, chain2, used2, n - 1, target - sc, strikesAllowed);
      if (rest !== null) return [{ w: e.w, strikes, score: sc }, ...rest];
    }
  }
  return null;
}

// ---- H2: one x4 chain, pot 74 -------------------------------------------
{
  const plan = findChain(1, makePyre(PYRES[1]), null, [], 4, 74, [0, 1]);
  if (plan) {
    console.log('H2 plan (seal x4 = 296):');
    for (const p of plan) console.log(`  ${p.w} strikes=${p.strikes} score=${p.score}`);
  } else console.log('H2: no plan found');
}

// ---- H3: 172 = 3p+q or p1*2+p2*2 or q+3p --------------------------------
{
  const pyre0 = makePyre(PYRES[2]);
  let found = null;
  // pattern [3,1]: chain of 3 (pot p, seal x3) then solo q, 3p+q=172
  const s0 = mkState(2, pyre0, null, []);
  outer3:
  for (const e1 of candidateWords(s0)) {
    const p1 = burnWordLetters(pyre0, e1.w, false);
    for (const [k1, sc1] of options(e1.w)) {
      const s1 = mkState(2, p1, e1.w[e1.w.length - 1], [e1.w]);
      for (const e2 of candidateWords(s1)) {
        const p2 = burnWordLetters(p1, e2.w, true);
        for (const [k2, sc2] of options(e2.w)) {
          const s2 = mkState(2, p2, e2.w[e2.w.length - 1], [e1.w, e2.w]);
          for (const e3 of candidateWords(s2)) {
            const pot = sc1 + sc2 + wordScore(e3.w, 0);
            const q = 172 - 3 * pot;
            if (q < 12 || q > 28 || q % 2 !== 0) continue;
            const p3 = burnWordLetters(p2, e3.w, true);
            const s3 = mkState(2, p3, null, [e1.w, e2.w, e3.w]);
            for (const e4 of candidateWords(s3)) {
              for (const [k4, sc4] of options(e4.w)) {
                if (sc4 !== q) continue;
                found = {
                  kind: '[3,1]',
                  words: [
                    { w: e1.w, strikes: k1, score: sc1 },
                    { w: e2.w, strikes: k2, score: sc2 },
                    { w: e3.w, strikes: 0, score: wordScore(e3.w, 0) },
                    { w: e4.w, strikes: k4, score: sc4 },
                  ],
                  pot, q,
                };
                break outer3;
              }
            }
          }
        }
      }
    }
  }
  if (!found) {
    // pattern [2,2]: two x2 chains, p1+p2=86
    outer2:
    for (const e1 of candidateWords(s0)) {
      const p1 = burnWordLetters(pyre0, e1.w, false);
      for (const [k1, sc1] of options(e1.w)) {
        const s1 = mkState(2, p1, e1.w[e1.w.length - 1], [e1.w]);
        for (const e2 of candidateWords(s1)) {
          const p2 = burnWordLetters(p1, e2.w, true);
          for (const [k2, sc2] of options(e2.w)) {
            const pot1 = sc1 + sc2;
            const pot2 = 86 - pot1;
            if (pot2 < 24 || pot2 > 56) continue;
            const chain2 = findChain(2, p2, null, [e1.w, e2.w], 2, pot2, [0, 1]);
            if (chain2) {
              found = {
                kind: '[2,2]',
                words: [
                  { w: e1.w, strikes: k1, score: sc1 },
                  { w: e2.w, strikes: k2, score: sc2 },
                  ...chain2,
                ],
                pot1, pot2,
              };
              break outer2;
            }
          }
        }
      }
    }
  }
  if (found) {
    console.log(`H3 plan ${found.kind} (bank 172):`);
    for (const p of found.words) console.log(`  ${p.w} strikes=${p.strikes} score=${p.score}`);
    console.log(`  pots: ${JSON.stringify(found.kind === '[3,1]' ? [found.pot, found.q] : [found.pot1, found.pot2])}`);
  } else console.log('H3: no plan found');
}
