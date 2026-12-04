// The keyboard half of the controls: the five vowel keys restore vowels, H buys a hint,
// S skips the word and Enter starts (or restarts) a round. Mouse clicks on the on-screen
// keys and buttons arrive through the same action objects, wired up in main.js.

import { VOWELS } from './heist.js';

/** Listen for keys and report each press to `handler` as an action; returns an unlisten function. */
export function createInput(handler) {
  function onKeyDown(event) {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toUpperCase();
    if (VOWELS.includes(key)) handler({ type: 'vowel', vowel: key });
    else if (key === 'H') handler({ type: 'hint' });
    else if (key === 'S') handler({ type: 'skip' });
    else if (key === 'ENTER') handler({ type: 'confirm' });
  }
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
