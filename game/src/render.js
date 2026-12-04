// Painting: the renderer reads the heist's plain state and writes it into the page. It
// owns the three screens (how to play, in play, case closed), the letter tiles, the
// detective's notebook on the vowel keys, and the one-line narration under the board
// that says what the last move did — the readable feedback the game promises.

import { ROUND_SECONDS, VOWELS, rankTitle } from './heist.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function multiplierFor(streak) {
  if (streak <= 0) return 1;
  return 1 + 0.1 * (Math.min(streak, 10) - 1);
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** What the feedback line says about the last thing that happened, and in what tone. */
function narrate(event) {
  if (event === null || event === undefined) return { text: '', tone: '' };
  switch (event.type) {
    case 'started':
      return { text: 'The Bandit was here moments ago. Read the clue, detective.', tone: '' };
    case 'restored':
      return { text: `${event.letter} is back where it belongs.`, tone: 'good' };
    case 'wrong':
      return { text: `No ${event.letter} hiding in this word — false lead! The trail cools (−${event.secondsLost} s) and the streak breaks.`, tone: 'bad' };
    case 'hinted':
      return { text: `The informant hands back an ${event.letter} (−${event.cost} pts).`, tone: 'hint' };
    case 'skipped':
      return { text: `${event.word} got away this time. A fresh trail opens…`, tone: '' };
    case 'solved': {
      const climb = event.streak % 3 === 0 ? ' The trail climbs — the Bandit’s words grow longer.' : '';
      return { text: `${event.word} is whole again!${event.clean ? ' Not one false lead.' : ''}${climb}`, tone: 'good' };
    }
    default:
      return { text: '', tone: '' };
  }
}

export function createRenderer() {
  const sections = {
    [SCREEN_HOWTO]: document.getElementById('screen-howto'),
    [SCREEN_PLAY]: document.getElementById('screen-play'),
    [SCREEN_OVER]: document.getElementById('screen-over'),
  };
  const timeValue = document.getElementById('hud-time');
  const streakValue = document.getElementById('hud-streak');
  const scoreValue = document.getElementById('hud-score');
  const wordsValue = document.getElementById('hud-words');
  const timerFill = document.getElementById('timer-fill');
  const clueText = document.getElementById('clue-text');
  const board = document.getElementById('board');
  const tiles = document.getElementById('tiles');
  const popup = document.getElementById('popup');
  const feedback = document.getElementById('feedback');
  const hintButton = document.getElementById('btn-hint');
  const padKeys = new Map();
  for (const button of document.querySelectorAll('.vowel-key')) {
    padKeys.set(button.dataset.vowel, { button, count: button.querySelector('.count') });
  }
  let lastPopupEvent = null;

  function showScreen(name) {
    for (const [key, section] of Object.entries(sections)) section.hidden = key !== name;
  }

  function renderTimer(state) {
    timeValue.textContent = formatClock(state.timeLeft);
    const share = Math.max(0, Math.min(1, state.timeLeft / ROUND_SECONDS));
    timerFill.style.width = `${share * 100}%`;
    timerFill.classList.toggle('low', state.timeLeft <= 15 && state.phase === 'playing');
  }

  function renderTiles(puzzle) {
    tiles.className = `tiles${puzzle.word.length >= 9 ? ' small' : puzzle.word.length >= 7 ? ' medium' : ''}`;
    const nextStolen = puzzle.slots.findIndex((slot) => slot.stolen && !slot.found);
    tiles.replaceChildren(
      ...puzzle.slots.map((slot, index) => {
        const tile = document.createElement('span');
        if (!slot.stolen) {
          tile.className = 'tile';
          tile.textContent = slot.letter;
        } else if (!slot.found) {
          tile.className = `tile stolen${index === nextStolen ? ' next' : ''}`;
          tile.textContent = '?';
        } else {
          tile.className = `tile ${slot.hinted ? 'hinted' : 'found'}`;
          tile.textContent = slot.letter;
        }
        return tile;
      }),
    );
  }

  function renderPlay(heist) {
    const state = heist.state;
    renderTimer(state);
    scoreValue.textContent = state.score.toLocaleString('en-US');
    wordsValue.textContent = String(state.solved);
    streakValue.textContent = state.streak <= 0 ? '×1.0' : `${state.streak} · ×${multiplierFor(state.streak).toFixed(1)}`;
    if (state.puzzle !== null) {
      clueText.textContent = state.puzzle.clue;
      renderTiles(state.puzzle);
      const notebook = heist.notebook();
      for (const vowel of VOWELS) {
        const key = padKeys.get(vowel);
        key.count.textContent = String(notebook[vowel]);
        key.button.classList.toggle('spent', notebook[vowel] === 0);
      }
      hintButton.disabled = state.puzzle.hintUsed;
    }
    const narration = narrate(state.lastEvent);
    feedback.textContent = narration.text;
    feedback.className = `feedback ${narration.tone}`;
    if (state.lastEvent !== null && state.lastEvent.type === 'wrong') {
      board.classList.remove('shake');
      void board.offsetWidth;
      board.classList.add('shake');
    }
    if (state.lastEvent !== null && state.lastEvent.type === 'solved' && state.lastEvent !== lastPopupEvent) {
      lastPopupEvent = state.lastEvent;
      popup.textContent = `+${state.lastEvent.gained}${state.lastEvent.clean ? ' · Clean getaway!' : ''}`;
      popup.classList.remove('show');
      void popup.offsetWidth;
      popup.classList.add('show');
    }
  }

  function renderOver(state, best) {
    document.getElementById('over-score').textContent = state.score.toLocaleString('en-US');
    document.getElementById('over-rank').textContent = rankTitle(state.score);
    document.getElementById('over-line').textContent =
      state.solved === 0
        ? 'The Bandit kept every vowel this time. The clues are still warm, though — one more look?'
        : `You put ${state.solved} word${state.solved === 1 ? '' : 's'} back together before the trail went cold. The Bandit is still out there, and so are the rest of the vowels.`;
    document.getElementById('stat-words').textContent = String(state.solved);
    document.getElementById('stat-streak').textContent = String(state.bestStreak);
    document.getElementById('stat-accuracy').textContent = `${state.presses === 0 ? 100 : Math.round((100 * state.goodPresses) / state.presses)}%`;
    document.getElementById('stat-hints').textContent = String(state.hintsUsed);
    document.getElementById('over-best').textContent = best > 0 ? `Best case so far: ${best.toLocaleString('en-US')} points.` : '';
  }

  return { showScreen, renderPlay, renderTimer, renderOver };
}
