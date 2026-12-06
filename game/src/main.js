// HOLLOW — entry point. Reads ?seed / ?shot, assembles state <-> render <->
// input, and paces the live game with plain timers (never used for scoring).
// Shot mode stages a scene through the real rules and sets window.__shotReady.

import { SEED, REPLAY_STRIDE, BEST_KEY, PLAYS_KEY, ADVANCE_MS, SEAL_MS, BURN_MS } from './config.js';
import { newRun, placeVowel, seal, continueRun, toggleHelp, closeHelp } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* private mode: play on */ }
}

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = params.get('seed');

let state = null;
let timer = null;
let best = 0;
let playCount = 0;

function schedule() {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  // The rules panel is a pause: nothing deals itself while it is open.
  if (state.helpOpen) return;
  if (state.phase === 'decision') {
    const ms = state.banner !== null && state.banner.kind === 'burn' ? BURN_MS : ADVANCE_MS;
    timer = setTimeout(() => {
      timer = null;
      continueRun(state);
      afterAction();
    }, ms);
  } else if (state.phase === 'sealed') {
    timer = setTimeout(() => {
      timer = null;
      continueRun(state);
      afterAction();
    }, SEAL_MS);
  }
}

function afterAction() {
  if (state.phase === 'done') {
    // The badge must be decided against the best this run started with, so
    // the flag is computed before best is raised; the guard keeps a second
    // call from overwriting it now that best already equals this score.
    if (state.final.isNewBest === undefined) state.final.isNewBest = state.final.score > best;
    best = Math.max(best, state.final.score);
    storageSet(BEST_KEY, String(best));
    state.best = best;
  }
  render(state);
  schedule();
}

function restart() {
  playCount++;
  storageSet(PLAYS_KEY, String(playCount));
  const seed = (SEED + playCount * REPLAY_STRIDE) >>> 0;
  state = newRun(seed);
  state.best = best;
  afterAction();
}

function dispatch(action) {
  switch (action.type) {
    case 'FILL': {
      if (state.helpOpen) break;
      const filling = state.phase === 'play';
      const moved = placeVowel(state, action.v);
      // Only a fill that changed something redraws and repaces: a vowel
      // pressed between words must not restart the decision window.
      if (moved || filling) afterAction();
      break;
    }
    case 'SEAL':
      // Sealing is a between-words decision; Enter in any other phase is
      // a no-op and must not restart the pacing timer either.
      if (!state.helpOpen && state.phase === 'decision') {
        seal(state);
        afterAction();
      }
      break;
    case 'HELP':
      toggleHelp(state);
      render(state);
      schedule();
      break;
    case 'CLOSE_HELP':
      closeHelp(state);
      render(state);
      schedule();
      break;
    case 'RESTART':
      if (state.phase === 'done') restart();
      break;
  }
}

if (shotName !== null) {
  // Screenshot mode: one fixed seed, four scenes of the same scripted run.
  // shot-mode is a still-frame switch for CSS only: no draining bar, no pop.
  const seed = seedParam !== null ? Number(seedParam) >>> 0 : SEED;
  if (shotName === 'done') storageSet(BEST_KEY, '1204'); // a previous best exists
  best = Number(storageGet(BEST_KEY) ?? 0) || 0;
  document.body.classList.add('shot-mode');
  state = stageShot(shotName, seed);
  state.best = best;
  render(state);
  window.__shotReady = true;
} else {
  // Live mode: replays climb through seeds deterministically.
  playCount = Number(storageGet(PLAYS_KEY) ?? 0) || 0;
  best = Number(storageGet(BEST_KEY) ?? 0) || 0;
  const seed = seedParam !== null
    ? Number(seedParam) >>> 0
    : (SEED + playCount * REPLAY_STRIDE) >>> 0;
  state = newRun(seed);
  state.best = best;
  // First run in this browser: open the rules so nobody has to guess the chain.
  if (playCount === 0) state.helpOpen = true;
  attachInput(dispatch);
  render(state);
  schedule();
}
