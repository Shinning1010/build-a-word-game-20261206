// Build-time lexicon validation for HOLLOW (not part of game/, never shipped
// in the dossier). Run: node tools/words-check.js
// Checks: totals per tier, duplicates, word length/charset, hint length,
// first-letter coverage (t1 >= 6 and t2 >= 4 for every A-Z), the exact ten
// zero-vowel words, vowel counts 1..4 elsewhere, and same-length skeleton
// collisions (warning only). Also reports how many words each hearth could
// ever deal, as information.

import { LEXICON } from '../game/src/lexicon.js';
import { PYRES, VOWELS, WORD_MIN, WORD_MAX, HINT_MAX } from '../game/src/config.js';
import { makePyre, canDeal } from '../game/src/pyre.js';

const ZERO_VOWELS = ['CRYPT', 'GLYPH', 'GYPSY', 'LYMPH', 'MYRRH', 'NYMPH', 'PYGMY', 'RHYTHM', 'SYZYGY', 'TRYST'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const errors = [];
const warnings = [];

const vowelCount = (w) => w.split('').filter((c) => VOWELS.includes(c)).length;
const skeleton = (w) => w.split('').map((c) => (VOWELS.includes(c) ? '_' : c)).join('');

// Per-tier totals.
const tiers = { 1: [], 2: [], 3: [] };
for (const e of LEXICON) {
  if (!e || typeof e.w !== 'string' || typeof e.h !== 'string' || ![1, 2, 3].includes(e.t)) {
    errors.push(`bad entry shape: ${JSON.stringify(e)}`);
    continue;
  }
  tiers[e.t].push(e);
}
console.log(`total: ${LEXICON.length}  t1: ${tiers[1].length}  t2: ${tiers[2].length}  t3: ${tiers[3].length}`);
if (LEXICON.length !== 620) errors.push(`total must be 620, got ${LEXICON.length}`);
if (tiers[1].length !== 220) errors.push(`t1 must be 220, got ${tiers[1].length}`);
if (tiers[2].length !== 260) errors.push(`t2 must be 260, got ${tiers[2].length}`);
if (tiers[3].length !== 140) errors.push(`t3 must be 140, got ${tiers[3].length}`);

// Duplicates, charset, lengths, hints.
const seen = new Map();
for (const e of LEXICON) {
  if (seen.has(e.w)) errors.push(`duplicate word: ${e.w}`);
  seen.set(e.w, e);
  if (!/^[A-Z]+$/.test(e.w)) errors.push(`not pure A-Z: ${e.w}`);
  if (e.w.length < WORD_MIN || e.w.length > WORD_MAX) errors.push(`length ${e.w.length} out of range: ${e.w}`);
  if (e.h.length > HINT_MAX) errors.push(`hint ${e.h.length} chars (> ${HINT_MAX}): ${e.w} -> ${e.h}`);
  if (e.h !== e.h.toLowerCase()) errors.push(`hint not lowercase: ${e.w} -> ${e.h}`);
  if (/[.!]$/.test(e.h)) errors.push(`hint ends with a period: ${e.w}`);
  const vc = vowelCount(e.w);
  if (vc === 0 && !ZERO_VOWELS.includes(e.w)) errors.push(`unexpected zero-vowel word: ${e.w}`);
  if (vc > 4) errors.push(`more than 4 vowels (base score would leave 12..18): ${e.w}`);
}

// Zero-vowel list: exactly the ten, all t3.
const zv = LEXICON.filter((e) => vowelCount(e.w) === 0).map((e) => e.w).sort();
if (JSON.stringify(zv) !== JSON.stringify([...ZERO_VOWELS].sort())) {
  errors.push(`zero-vowel set mismatch: ${zv.join(',')}`);
}
for (const w of ZERO_VOWELS) {
  const e = seen.get(w);
  if (!e) errors.push(`missing zero-vowel word: ${w}`);
  else if (e.t !== 3) errors.push(`zero-vowel word not t3: ${w}`);
}

// First-letter coverage.
for (const letter of LETTERS) {
  const c1 = tiers[1].filter((e) => e.w[0] === letter).length;
  const c2 = tiers[2].filter((e) => e.w[0] === letter).length;
  if (c1 < 6) errors.push(`t1 coverage: ${letter} has ${c1} (< 6)`);
  if (c2 < 4) errors.push(`t2 coverage: ${letter} has ${c2} (< 4)`);
}
const cover = LETTERS.map((l) => `${l}:${tiers[1].filter((e) => e.w[0] === l).length}/${tiers[2].filter((e) => e.w[0] === l).length}`).join(' ');
console.log(`coverage t1/t2 per letter: ${cover}`);

// Same-length skeleton collisions: warning only (hints disambiguate).
const bySkeleton = new Map();
for (const e of LEXICON) {
  const key = `${e.w.length}:${skeleton(e.w)}`;
  if (!bySkeleton.has(key)) bySkeleton.set(key, []);
  bySkeleton.get(key).push(e.w);
}
for (const key of [...bySkeleton.keys()].sort()) {
  const ws = bySkeleton.get(key);
  if (ws.length > 1) warnings.push(`skeleton collision ${key}: ${ws.sort().join(' ')}`);
}

// Dealability report (informational): letters J K Q V X Z appear in no pyre,
// so words carrying them can never be dealt; coverage still requires them.
const pools = PYRES.map(makePyre);
let dealable = 0;
for (const e of LEXICON) {
  if (pools.some((p) => canDeal(p, e.w, false))) dealable++;
}
console.log(`dealable in at least one hearth's full pyre: ${dealable}/${LEXICON.length}`);

for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`ERROR: ${e}`);
  console.error(`words-check: ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}
console.log(`words-check: OK (0 errors, ${warnings.length} warnings)`);
