// The screenshot scenes behind ?shot=start|play|end (with &seed=N). Each scene drives the
// real game by its real moves — pressing the vowels the current word still hides, taking
// a hint, skipping — from a freshly seeded round, so the frame is a moment a short game
// truly reaches and the same seed always stages the same frame. Only the clock is set
// by hand, to the moment the scene is meant to show.

import { SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** Press the vowels the current word still hides, one slot at a time, until it is solved. */
function solveCurrentWord(heist) {
  const state = heist.state;
  const puzzle = state.puzzle;
  let guard = 0;
  while (state.puzzle === puzzle && puzzle.slots.some((slot) => slot.stolen && !slot.found) && guard < 40) {
    const next = puzzle.slots.find((slot) => slot.stolen && !slot.found);
    heist.pressVowel(next.letter);
    guard += 1;
  }
}

/** A vowel the current word does not still need: pressing it is a false lead. */
function falseLead(heist) {
  const notebook = heist.notebook();
  return Object.keys(notebook).find((vowel) => notebook[vowel] === 0);
}

/**
 * Stage the named scene on `heist` and return the screen to draw over it:
 * start is the how-to-play screen itself; play is a round well under way — four words
 * restored, a streak of four, and the fifth word open with a hinted vowel (violet) and a
 * restored one (green) already on the board; end is a finished round's case-closed board.
 */
export function stageShot(heist, name) {
  const state = heist.state;
  if (name !== 'play' && name !== 'end') return SCREEN_HOWTO;

  heist.start();
  if (name === 'play') {
    let lastSolved = null;
    for (let index = 0; index < 4; index += 1) {
      solveCurrentWord(heist);
      lastSolved = state.lastEvent;
    }
    heist.useHint();
    const next = state.puzzle.slots.find((slot) => slot.stolen && !slot.found);
    if (next !== undefined) heist.pressVowel(next.letter);
    state.timeLeft = 47.4;
    if (lastSolved !== null) state.lastEvent = { ...lastSolved, staged: true };
    return SCREEN_PLAY;
  }

  // end: a full round, played out honestly — seven clean solves, one hint along the way,
  // one false lead, one word let go — and then the clock runs out on the ninth solve.
  for (let index = 0; index < 7; index += 1) {
    if (index === 2) heist.useHint();
    solveCurrentWord(heist);
  }
  const lead = falseLead(heist);
  if (lead !== undefined) heist.pressVowel(lead);
  solveCurrentWord(heist);
  heist.skipWord();
  solveCurrentWord(heist);
  heist.tick(state.timeLeft + 1);
  return SCREEN_OVER;
}
