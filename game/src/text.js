// HOLLOW — every piece of English copy in the game: the seven rules, the
// controls line, banners, HUD labels and the settlement screen. Kept in one
// file so wording is reviewed in one place.

export const TITLE = 'HOLLOW';
export const SUBTITLE = 'a word game of burning letters';

export const RULES = [
  'Every word here has lost its vowels. The consonants stay; the gaps are what you fill.',
  'Click a glowing vowel, or press A E I O U. A right vowel locks in green and burns that letter out of the pyre for good.',
  "A wrong vowel costs one of the word's three tries. Three wrong and the word burns: the pot, the chain, and a spark go with it.",
  'Each word must start with the chain letter — the last letter of the word before. The chain multiplies your pot: x1, x2, x3, x4.',
  'Enter or SEAL & BANK keeps the pot. Wait one word longer and it doubles; lose the word and you lose all of it.',
  'Three hearths, four words each, three sparks. Some words have no A E I O U at all — they pay +20 on sight.',
];

export const CONTROLS_LINE =
  'Mouse: vowels, SEAL, ? — Keyboard: A E I O U, Enter to seal, H for help, R to restart. No undo.';

export const HELP_TITLE = 'HOW TO PLAY';
export const EXAMPLE_LABEL = 'a solved word';

export const SEAL_LABEL = 'SEAL & BANK';
export const HELP_BUTTON = '?';
export const PLAY_AGAIN = 'PLAY AGAIN (R)';

export const DONE_TITLE = 'HOLLOW — RUN COMPLETE';
export const DONE_EARLY = 'HOLLOW — RUN ENDED EARLY';
export const DONE_SCORE = 'SCORE';
export const DONE_BEST = 'BEST';
export const DONE_CHAIN = 'LONGEST CHAIN';
export const DONE_WORDS = 'WORDS';
export const DONE_SPARKS = 'SPARKS LEFT';
export const DONE_HEARTHS = 'HEARTHS';
export const NEW_BEST = 'NEW BEST';

export const HUD_HEARTH = 'HEARTH';
export const HUD_SCORE = 'SCORE';
export const HUD_POT = 'POT';
export const HUD_CHAIN = 'CHAIN';
export const HUD_PYRE = 'PYRE';
export const HUD_TRIES = 'TRIES';

export function hearthLabel(hearth, names) {
  return `${HUD_HEARTH} ${hearth + 1}/3 · ${names[hearth]}`;
}

export function potLabel(pot, mult, bank) {
  return `${HUD_POT} ${pot} ×${mult} = ${bank}`;
}

export function chainLabel(letter) {
  return letter === null ? `${HUD_CHAIN} → free` : `${HUD_CHAIN} → ${letter}`;
}

export function sealLabel(bank) {
  return `${SEAL_LABEL} ${bank}`;
}

export function bannerText(banner) {
  if (banner === null) return '';
  switch (banner.kind) {
    case 'seal':
      return `SEALED ×${banner.mult} · +${banner.amount}`;
    case 'hearth':
      return `HEARTH BANKED ×${banner.mult} · +${banner.amount}`;
    case 'pyreout':
      return banner.amount > 0 ? `PYRE OUT · BANKED ×${banner.mult} +${banner.amount}` : 'PYRE OUT';
    case 'burn':
      return `THE FIRE TOOK ${banner.amount}`;
    case 'unburned':
      return `+${banner.amount} UNBURNED`;
    case 'novowels':
      return `+${banner.amount} NO VOWELS`;
    case 'solved':
      return `+${banner.amount}`;
    default:
      return '';
  }
}

export function burnAnswerText(word) {
  return `it was ${word}`;
}

export function decisionSubText(bank, nextMult, capped) {
  return capped
    ? `ENTER BANKS ${bank} NOW · ×${nextMult} IS THE CAP — THE POT STILL GROWS`
    : `ENTER BANKS ${bank} NOW · ONE MORE WORD PLAYS FOR ×${nextMult}`;
}
