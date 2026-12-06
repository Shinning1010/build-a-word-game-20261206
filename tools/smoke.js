// HOLLOW smoke test (build-time only, not part of game/): a ghost player
// solves every word perfectly with a fixed seed and seals at x4, driving the
// real state machine. Run twice and diff: the output must be identical.

import { newRun, placeVowel, seal, continueRun } from '../game/src/state.js';
import { SEED } from '../game/src/config.js';

const s = newRun(SEED);
const lines = [];
let guard = 0;
while (s.phase !== 'done' && guard < 200) {
  guard++;
  if (s.phase === 'play') {
    const word = s.word;
    const slot = word.slots[word.cursor];
    placeVowel(s, word.w[slot]);
  } else if (s.phase === 'decision') {
    const w = s.word;
    lines.push(`H${s.hearth + 1} ${w.w} strikes=${w.strikes} burned=${w.burned} pot=${s.pot} chain=${s.chainLen}`);
    if (s.chainLen >= 4) {
      seal(s);
      lines.push(`SEAL x${s.banner ? s.banner.mult : '?'} +${s.banner ? s.banner.amount : 0} -> score ${s.score}`);
    } else {
      continueRun(s);
    }
  } else if (s.phase === 'sealed') {
    continueRun(s);
  }
}
lines.push(`DONE score=${s.final.score} rating=${s.final.rating} words=${s.final.wordsDone}/${s.final.wordsDealt} sparks=${s.final.sparks} longest=${s.final.longestChain} hearths=${s.final.hearthScores.join('/')}`);
console.log(lines.join('\n'));
