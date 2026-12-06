// HOLLOW — input: keyboard and mouse bound to a small action vocabulary.
// The dispatcher (main.js) decides what each action does to the state.

const FILL_KEYS = ['a', 'e', 'i', 'o', 'u'];

export function attachInput(dispatch) {
  document.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (FILL_KEYS.includes(k)) {
      ev.preventDefault();
      dispatch({ type: 'FILL', v: k.toUpperCase() });
    } else if (k === 'enter') {
      ev.preventDefault();
      dispatch({ type: 'SEAL' });
    } else if (k === 'h' || k === '?') {
      ev.preventDefault();
      dispatch({ type: 'HELP' });
    } else if (k === 'escape') {
      dispatch({ type: 'CLOSE_HELP' });
    } else if (k === 'r') {
      dispatch({ type: 'RESTART' });
    }
  });

  document.addEventListener('click', (ev) => {
    const target = ev.target;
    const key = target.closest('.vowel-key');
    if (key !== null) {
      dispatch({ type: 'FILL', v: key.dataset.v });
      return;
    }
    const id = target.closest('button') !== null ? target.closest('button').id : '';
    if (id === 'seal-button') dispatch({ type: 'SEAL' });
    else if (id === 'help-button') dispatch({ type: 'HELP' });
    else if (id === 'help-close') dispatch({ type: 'CLOSE_HELP' });
    else if (id === 'play-again') dispatch({ type: 'RESTART' });
  });
}
