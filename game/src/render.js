// HOLLOW — rendering: reads the state and paints the DOM. Nothing here
// mutates game state; every visual is a pure function of the current run.

import { LETTERS, VOWELS, HEARTH_NAMES, TRIES, MULT_CAP, ADVANCE_MS, SEAL_MS, BURN_MS, pyreLetters } from './config.js';
import { left } from './pyre.js';
import { displayPot, displayMult, displayBank, chainDisplay, chainMult } from './rules.js';
import {
  TITLE, SUBTITLE, RULES, CONTROLS_LINE, HELP_TITLE, EXAMPLE_LABEL,
  PLAY_AGAIN, DONE_TITLE, DONE_EARLY, DONE_BEST, DONE_CHAIN, DONE_WORDS, DONE_SPARKS,
  NEW_BEST, hearthLabel, potLabel, chainLabel, sealLabel, bannerText, burnAnswerText,
  decisionSubText,
} from './text.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function byId(id) {
  return document.getElementById(id);
}

export function render(s) {
  renderHud(s);
  renderPlay(s);
  renderKeys(s);
  renderPyre(s);
  renderBottom(s);
  renderTimer(s);
  renderHelp(s);
  const done = byId('done-screen');
  if (s.phase === 'done') {
    renderDone(s);
    done.hidden = false;
  } else {
    done.hidden = true;
  }
  byId('help-panel').hidden = !s.helpOpen;
}

function renderHud(s) {
  byId('wordmark').textContent = TITLE;
  byId('subtitle').textContent = SUBTITLE;
  byId('hearth-label').textContent = hearthLabel(s.hearth, HEARTH_NAMES);
  byId('score-label').textContent = `SCORE ${s.score}`;

  const sparks = byId('sparks');
  clear(sparks);
  for (let i = 0; i < 3; i++) {
    sparks.appendChild(el('span', i < s.sparks ? '' : 'spark-out', '♥'));
  }

  const pot = displayPot(s);
  const mult = displayMult(s);
  const bank = displayBank(s);
  const potNode = byId('pot-label');
  clear(potNode);
  potNode.appendChild(el('span', '', `POT ${pot} `));
  potNode.appendChild(el('span', 'pot-mult', `×${mult}`));
  potNode.appendChild(el('span', '', ' = '));
  potNode.appendChild(el('span', 'pot-bank', String(bank)));

  const pips = byId('mult-pips');
  clear(pips);
  for (let i = 1; i <= MULT_CAP; i++) {
    pips.appendChild(el('span', i <= mult ? 'pip on' : 'pip'));
  }

  byId('chain-label').textContent = chainLabel(chainDisplay(s));
}

function renderPlay(s) {
  const hint = byId('hint');
  const skeleton = byId('skeleton');
  const tries = byId('tries');
  const banner = byId('banner');
  clear(skeleton);
  clear(tries);

  const word = s.word;
  if (word === null) {
    hint.textContent = '';
    banner.hidden = true;
    return;
  }

  hint.textContent = word.h;
  // While a banner is up the word is already resolved: hide the hint so the
  // banner owns the top of the play area without covering any text.
  const bannerUp = s.banner !== null && (s.phase === 'decision' || s.phase === 'sealed');
  hint.style.visibility = bannerUp ? 'hidden' : 'visible';

  if (word.burned) {
    // the fire took it: reveal the whole answer in red
    const wrap = el('span', 'word-burned');
    wrap.style.display = 'flex';
    wrap.style.gap = '14px';
    for (const c of word.w) wrap.appendChild(el('span', 'letter', c));
    skeleton.appendChild(wrap);
  } else {
    const slotAt = new Map();
    word.slots.forEach((pos, i) => slotAt.set(pos, i));
    for (let i = 0; i < word.w.length; i++) {
      if (slotAt.has(i)) {
        const si = slotAt.get(i);
        const filled = word.filled[si];
        const slot = el('span', 'slot', filled ?? '');
        if (filled !== null) slot.classList.add('locked');
        if (s.phase === 'play' && si === word.cursor && !word.done) slot.classList.add('current');
        if (word.flash !== null && word.flash.slot === i && !word.flash.ok) slot.classList.add('flash-bad');
        // A right fill pops once, on the slot that was just filled, and only
        // while the word is still open: no replay on later redraws.
        if (word.flash !== null && word.flash.slot === i && word.flash.ok
            && word.cursor > 0 && word.slots[word.cursor - 1] === i
            && s.phase !== 'sealed') slot.classList.add('flash-good');
        skeleton.appendChild(slot);
      } else {
        skeleton.appendChild(el('span', 'letter', word.w[i]));
      }
    }
  }

  tries.appendChild(el('span', 'tries-label', 'TRIES'));
  for (let i = 0; i < TRIES; i++) {
    tries.appendChild(el('span', i < word.strikes ? 'try-dot spent' : 'try-dot'));
  }

  const showBanner = s.banner !== null && (s.phase === 'decision' || s.phase === 'sealed');
  banner.hidden = !showBanner;
  if (showBanner) {
    clear(banner);
    banner.className = '';
    if (s.banner.kind === 'seal' || s.banner.kind === 'hearth' || s.banner.kind === 'pyreout') banner.classList.add('banner-seal');
    if (s.banner.kind === 'burn') banner.classList.add('banner-burn');
    banner.appendChild(el('span', '', bannerText(s.banner)));
    if (s.banner.kind === 'burn') banner.appendChild(el('span', 'banner-sub', burnAnswerText(s.banner.word)));
    const betting = s.phase === 'decision' && s.pot > 0
      && (s.banner.kind === 'solved' || s.banner.kind === 'unburned' || s.banner.kind === 'novowels');
    if (betting) {
      banner.appendChild(el('span', 'banner-sub bet-line',
        decisionSubText(displayBank(s), chainMult(s.chainLen + 1), s.chainLen >= MULT_CAP)));
    }
  }
}

function renderKeys(s) {
  const keys = byId('vowel-keys');
  clear(keys);
  const word = s.word;
  const filling = s.phase === 'play' && word !== null && !word.done;
  const freeSlot = filling && word.freeFirst && word.slots[word.cursor] === 0;
  for (const v of VOWELS) {
    const count = left(s.pyre, v);
    const isFreeAnswer = freeSlot && word.w[0] === v;
    const usable = filling && (count > 0 || isFreeAnswer);
    const key = el('button', 'vowel-key', v);
    key.type = 'button';
    key.dataset.v = v;
    if (!usable) key.classList.add('key-dead');
    if (isFreeAnswer) key.classList.add('key-free');
    key.appendChild(el('span', 'key-count', String(count)));
    keys.appendChild(key);
  }
}

// The bar shows exactly the letters this hearth's pyre holds, so every cell
// on screen is a letter the fire can actually take.
function renderPyre(s) {
  const bar = byId('pyre-bar');
  clear(bar);
  for (const letter of pyreLetters(s.hearth)) {
    const count = left(s.pyre, letter);
    const cell = el('span', 'pyre-cell');
    if (count === 0) cell.classList.add('pyre-out');
    if (VOWELS.includes(letter)) cell.classList.add('pyre-vowel');
    cell.appendChild(el('span', 'pyre-letter', letter));
    cell.appendChild(el('span', 'pyre-count', String(count)));
    bar.appendChild(cell);
  }
}

function renderBottom(s) {
  const seal = byId('seal-button');
  seal.textContent = sealLabel(displayBank(s));
  // While a word is still being filled the number is a projection of what
  // sealing will pay once it resolves: show it, but mark the button idle.
  const idle = s.phase === 'play' || s.phase === 'sealed' || s.phase === 'done' || (s.phase === 'decision' && s.pot === 0);
  seal.classList.toggle('seal-idle', idle);
  seal.classList.toggle('seal-armed', s.phase === 'decision' && s.pot > 0 && !s.helpOpen);

  const history = byId('history');
  clear(history);
  for (const h of s.history) {
    const chip = el('span', 'chip');
    if (h.status === 'burned') chip.classList.add('chip-burned');
    if (h.status === 'unburned') chip.classList.add('chip-unburned');
    chip.appendChild(el('span', '', `${h.w} ${h.status === 'burned' ? '✗' : '✓'} `));
    chip.appendChild(el('span', 'chip-score', h.status === 'burned' ? 'burned' : `+${h.score}`));
    history.appendChild(chip);
  }
}

let timerKey = '';

// A thin bar that drains over exactly the pacing the live timer is running.
// Pure CSS: no timer here, no clock read. It restarts only when a new window
// opens, and it is hidden while the rules panel pauses the game.
function renderTimer(s) {
  const bar = byId('decision-timer');
  const show = (s.phase === 'decision' || s.phase === 'sealed') && !s.helpOpen;
  bar.hidden = !show;
  if (!show) { timerKey = ''; return; }
  const burn = s.banner !== null && s.banner.kind === 'burn';
  const ms = s.phase === 'sealed' ? SEAL_MS : burn ? BURN_MS : ADVANCE_MS;
  const key = `${s.phase}:${s.wordsDealt}:${ms}`;
  if (key === timerKey) return;
  timerKey = key;
  bar.style.setProperty('--timer-ms', `${ms}ms`);
  bar.classList.remove('run');
  void bar.offsetWidth;
  bar.classList.add('run');
}

function renderDone(s) {
  const done = byId('done-screen');
  clear(done);
  const f = s.final;
  done.appendChild(el('div', 'done-title', f.endedEarly ? DONE_EARLY : DONE_TITLE));
  done.appendChild(el('div', 'done-score', String(f.score)));
  if (f.isNewBest === true) done.appendChild(el('div', 'done-newbest', NEW_BEST));
  done.appendChild(el('div', 'done-rating', f.rating));

  const stats = el('div', 'done-stats');
  const best = el('span', '', `${DONE_BEST} `);
  best.appendChild(el('b', '', String(s.best ?? 0)));
  stats.appendChild(best);
  const chain = el('span', '', `${DONE_CHAIN} `);
  chain.appendChild(el('b', '', String(f.longestChain)));
  stats.appendChild(chain);
  const words = el('span', '', `${DONE_WORDS} `);
  words.appendChild(el('b', '', `${f.wordsDone}/${f.wordsDealt}`));
  stats.appendChild(words);
  const sparks = el('span', '', `${DONE_SPARKS} `);
  sparks.appendChild(el('b', '', String(f.sparks)));
  stats.appendChild(sparks);
  done.appendChild(stats);

  const hearths = el('div', 'done-hearths');
  for (let i = 0; i < HEARTH_NAMES.length; i++) {
    const row = el('div', 'hearth-row');
    row.appendChild(el('span', '', HEARTH_NAMES[i]));
    row.appendChild(el('span', '', String(f.hearthScores[i])));
    hearths.appendChild(row);
  }
  done.appendChild(hearths);

  const again = el('button', '', PLAY_AGAIN);
  again.type = 'button';
  again.id = 'play-again';
  done.appendChild(again);
}

function renderHelp(s) {
  const panel = byId('help-panel');
  if (!s.helpOpen) return;
  clear(panel);
  panel.appendChild(el('div', 'help-title', HELP_TITLE));
  const ol = el('ol');
  for (const rule of RULES) ol.appendChild(el('li', '', rule));
  panel.appendChild(ol);
  panel.appendChild(el('div', 'controls-line', CONTROLS_LINE));

  const box = el('div', 'example-box');
  box.appendChild(el('span', 'example-label', EXAMPLE_LABEL));
  box.appendChild(el('span', 'example-skeleton', 'C _ N D L _'));
  box.appendChild(el('span', 'example-arrow', '→'));
  box.appendChild(el('span', 'example-word', 'CANDLE ✓'));
  box.appendChild(el('span', 'example-score', '+24'));
  panel.appendChild(box);

  const close = el('button', '', '✕');
  close.type = 'button';
  close.id = 'help-close';
  panel.appendChild(close);
}
