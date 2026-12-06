// HOLLOW — the four screenshot scenes. Each scene drives the REAL state
// machine (newRun / placeVowel / seal / continueRun) with a scripted draw:
// the rng factory picks the planned word out of the legal candidate list, so
// every deal still passes the real tier/chain/pyre rules. A ghost solver
// reads the answer to fill vowels, injecting the scripted wrong tries.
// Nothing here hand-edits state fields.
//
// The script tells one run: H1 CANDLE -> EMBER (one wrong try) -> RIDGE ->
// ENTER, sealed x4 = 344; H2 ACORN -> NARROW -> WHEEL -> LILY, x4 = 296;
// H3 AMNESTY -> YULE -> EGRET sealed x3 = 156, then CASINO banked x1 = 16.
// Total 812, FLAMEBEARER.

import { newRun, placeVowel, seal, continueRun } from './state.js';
import { candidateWords } from './deal.js';
import { VOWELS } from './config.js';

const SCRIPT = [
  // hearth 1 — KINDLING
  { w: 'CANDLE', strikes: 0, after: 'continue' },
  { w: 'EMBER', strikes: 1, after: 'continue' },
  { w: 'RIDGE', strikes: 0, after: 'continue' },
  { w: 'ENTER', strikes: 0, after: 'seal' },
  // hearth 2 — FLARE
  { w: 'ACORN', strikes: 0, after: 'continue' },
  { w: 'NARROW', strikes: 0, after: 'continue' },
  { w: 'WHEEL', strikes: 1, after: 'continue' },
  { w: 'LILY', strikes: 1, after: 'seal' },
  // hearth 3 — WILDFIRE
  { w: 'AMNESTY', strikes: 1, after: 'continue' },
  { w: 'YULE', strikes: 1, after: 'continue' },
  { w: 'EGRET', strikes: 0, after: 'seal' },
  { w: 'CASINO', strikes: 1, after: 'continue' }, // hearth end banks it x1
];

// The scripted draw: return a value that lands dealWord's
// candidates[floor(rng() * len)] on the planned word.
function pickerFactory(queue) {
  return (s) => () => {
    const want = queue.shift();
    if (want === undefined) return 0.5;
    const candidates = candidateWords(s);
    const index = candidates.findIndex((e) => e.w === want);
    if (index < 0) throw new Error(`shot script: ${want} is not a legal candidate`);
    return (index + 0.5) / candidates.length;
  };
}

function wrongVowel(answer) {
  return answer === 'I' ? 'A' : 'I';
}

function solve(s, strikes) {
  for (let i = 0; i < strikes; i++) {
    const slot = s.word.slots[s.word.cursor];
    placeVowel(s, wrongVowel(s.word.w[slot]));
  }
  while (s.phase === 'play') {
    const slot = s.word.slots[s.word.cursor];
    placeVowel(s, s.word.w[slot]);
  }
}

// Run the script up to `stopAfter` steps (a step = one word resolved and its
// after-action taken). 'play' and 'rules' stop mid-RIDGE with I locked in.
export function stageShot(name, seed) {
  const queue = SCRIPT.map((step) => step.w);
  const s = newRun(seed, pickerFactory(queue));

  if (name === 'play' || name === 'rules') {
    // CANDLE solved, EMBER solved with one wrong try, RIDGE dealt: lock I.
    solve(s, 0); continueRun(s);
    solve(s, 1); continueRun(s);
    placeVowel(s, 'I');
    if (name === 'rules') s.helpOpen = true;
    return s;
  }

  if (name === 'seal') {
    solve(s, 0); continueRun(s);
    solve(s, 1); continueRun(s);
    solve(s, 0); continueRun(s);
    solve(s, 0);
    seal(s); // SEALED x4 +344, banner up, pot 0 x1
    return s;
  }

  if (name === 'done') {
    for (const step of SCRIPT) {
      solve(s, step.strikes);
      if (step.after === 'seal') {
        seal(s);
        continueRun(s);
      } else {
        continueRun(s);
      }
    }
    return s; // phase 'done', 812 = 344 + 296 + 172
  }

  throw new Error(`unknown shot: ${name}`);
}
