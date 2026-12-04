// Boot and the one loop: the heist (src/heist.js) holds the game, the renderer
// (src/render.js) paints it, and this file wires the player's moves — keys, clicks and
// the 90-second clock — between them. A round runs on a 100 ms heartbeat that only
// advances the timer; everything else moves when the player does.
//
// ?seed=N fixes the order the words are dealt. ?shot=start|play|end (with &seed=N)
// stages that screenshot scene instead of running the game, paints it twice and sets
// window.__shotReady for the screenshot tool.

import { createRandom } from './random.js';
import { createHeist } from './heist.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { createInput } from './input.js';
import { sound, unlockSound } from './sound.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'vowel-heist-best';
const TICK_SECONDS = 0.1;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const heist = createHeist(createRandom(seed));
const renderer = createRenderer();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();
let heartbeat = null;

function stopClock() {
  if (heartbeat !== null) window.clearInterval(heartbeat);
  heartbeat = null;
}

function finishRound() {
  stopClock();
  best = Math.max(best, heist.state.score);
  saveBest(best);
  renderer.renderOver(heist.state, best);
  renderer.showScreen(SCREEN_OVER);
  sound.over();
}

function startClock() {
  stopClock();
  heartbeat = window.setInterval(() => {
    const event = heist.tick(TICK_SECONDS);
    renderer.renderTimer(heist.state);
    if (event !== null && event.type === 'over') finishRound();
  }, TICK_SECONDS * 1000);
}

function startRound() {
  heist.start();
  heist.state.lastEvent = { type: 'started' };
  renderer.showScreen(SCREEN_PLAY);
  renderer.renderPlay(heist);
  startClock();
}

function handleAction(action) {
  unlockSound();
  if (action.type === 'start' || action.type === 'confirm') {
    if (heist.state.phase !== 'playing') startRound();
    return;
  }
  if (heist.state.phase !== 'playing') return;
  let event = null;
  if (action.type === 'vowel') event = heist.pressVowel(action.vowel);
  else if (action.type === 'hint') event = heist.useHint();
  else if (action.type === 'skip') event = heist.skipWord();
  if (event !== null) {
    if (event.type === 'restored') sound.restored();
    else if (event.type === 'wrong') sound.wrong();
    else if (event.type === 'hinted') sound.hinted();
    else if (event.type === 'solved') sound.solved();
  }
  renderer.renderPlay(heist);
  if (heist.state.phase === 'over') finishRound();
}

function runShot(name) {
  const screen = stageShot(heist, name);
  renderer.showScreen(screen);
  if (screen === SCREEN_PLAY) renderer.renderPlay(heist);
  if (screen === SCREEN_OVER) renderer.renderOver(heist.state, Math.max(best, heist.state.score));
  let painted = 0;
  function paint() {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot !== null) {
  runShot(shot);
} else {
  renderer.showScreen(SCREEN_HOWTO);
  createInput(handleAction);
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (target === null) return;
    const kind = target.dataset.action;
    if (kind === 'vowel') handleAction({ type: 'vowel', vowel: target.dataset.vowel });
    else if (kind === 'start') handleAction({ type: 'start' });
    else if (kind === 'hint') handleAction({ type: 'hint' });
    else if (kind === 'skip') handleAction({ type: 'skip' });
  });
}
