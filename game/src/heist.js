// The heist itself: the whole game as a small state machine with no DOM in it, so it can be
// driven by the renderer, by the keyboard, or by a test. The Vowel Bandit has struck a word
// and made off with every A, E, I, O and U in it; the player wins them back one press at a
// time before the 90-second trail goes cold.
//
// Rules in one breath: press a vowel and, if it is still hiding in the word, its leftmost
// hiding place is restored (a letter the word still needs can never be a wrong press);
// press one the word does not still need and the trail cools by 2 seconds and the streak
// breaks. Restore every stolen vowel to solve the word and score it; every third solve
// the words grow longer. One hint per word buys back a vowel for 20 points; skipping a
// word costs the streak and nothing else.

import { RANKS, WORD_BANK } from './words.js';
import { pickRandom } from './random.js';

export const ROUND_SECONDS = 90;
export const HINT_COST = 20;
export const WRONG_PRESS_SECONDS = 2;
export const CLEAN_WORD_BONUS = 25;
export const BASE_WORD_POINTS = 30;
export const POINTS_PER_VOWEL = 15;

export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const VOWEL_SET = new Set(VOWELS);

/** The word lengths in play at each trail level: every third solve raises the level. */
export const TRAIL_BANDS = [
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 10],
];

export function isVowel(letter) {
  return VOWEL_SET.has(letter);
}

/** The indices of `word` the Bandit emptied: every A, E, I, O and U in it. */
export function stolenIndices(word) {
  const indices = [];
  for (let index = 0; index < word.length; index += 1) {
    if (isVowel(word[index])) indices.push(index);
  }
  return indices;
}

/** The detective rank a finished score earns. */
export function rankTitle(score) {
  let title = RANKS[0].title;
  for (const rank of RANKS) if (score >= rank.min) title = rank.title;
  return title;
}

/**
 * A fresh heist, dealt by `random` (see random.js). The returned object is the whole game:
 * its `state` is plain data the renderer reads, and its methods are the only moves a
 * player can make. Each method returns an event naming what just happened, or null when
 * the move does not apply (the round is over, the letter is not a vowel, and so on).
 */
export function createHeist(random) {
  const state = {
    phase: 'ready', // 'ready' | 'playing' | 'over'
    timeLeft: ROUND_SECONDS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    skipped: 0,
    mistakes: 0,
    hintsUsed: 0,
    presses: 0,
    goodPresses: 0,
    usedWords: [],
    puzzle: null, // { word, clue, slots: [{ letter, stolen, found, hinted }] , mistakes, hintUsed }
    lastEvent: null,
  };

  function trailLevel() {
    return Math.min(TRAIL_BANDS.length - 1, Math.floor(state.solved / 3));
  }

  function dealPuzzle() {
    const [shortest, longest] = TRAIL_BANDS[trailLevel()];
    const fresh = WORD_BANK.filter(
      (entry) => entry.word.length >= shortest && entry.word.length <= longest && !state.usedWords.includes(entry.word),
    );
    const pool = fresh.length > 0 ? fresh : WORD_BANK.filter((entry) => entry.word.length >= shortest && entry.word.length <= longest);
    const entry = pickRandom(random, pool);
    state.usedWords.push(entry.word);
    const stolen = new Set(stolenIndices(entry.word));
    state.puzzle = {
      word: entry.word,
      clue: entry.clue,
      slots: [...entry.word].map((letter, index) => ({ letter, stolen: stolen.has(index), found: !stolen.has(index), hinted: false })),
      mistakes: 0,
      hintUsed: false,
    };
  }

  /** How many of `letter` are still hiding in the current word (0 once the round is over). */
  function hiddenCount(letter) {
    if (state.puzzle === null) return 0;
    return state.puzzle.slots.filter((slot) => slot.stolen && !slot.found && slot.letter === letter).length;
  }

  function solvePuzzle() {
    const puzzle = state.puzzle;
    const vowelCount = puzzle.slots.filter((slot) => slot.stolen).length;
    const clean = puzzle.mistakes === 0 && !puzzle.hintUsed;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const multiplier = 1 + 0.1 * (Math.min(state.streak, 10) - 1);
    const gained = Math.round((BASE_WORD_POINTS + POINTS_PER_VOWEL * vowelCount + (clean ? CLEAN_WORD_BONUS : 0)) * multiplier);
    state.score += gained;
    state.solved += 1;
    const event = { type: 'solved', word: puzzle.word, gained, clean, streak: state.streak };
    dealPuzzle();
    return event;
  }

  const heist = {
    state,

    /** The trail level the round has reached (0-based): longer words live higher up. */
    level() {
      return trailLevel();
    },

    /** Vowels still hiding, per letter, for the detective's notebook: { A: n, E: n, ... }. */
    notebook() {
      const counts = {};
      for (const vowel of VOWELS) counts[vowel] = hiddenCount(vowel);
      return counts;
    },

    /** Start a fresh round: the clock, the score and the first struck word. */
    start() {
      state.phase = 'playing';
      state.timeLeft = ROUND_SECONDS;
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.solved = 0;
      state.skipped = 0;
      state.mistakes = 0;
      state.hintsUsed = 0;
      state.presses = 0;
      state.goodPresses = 0;
      state.usedWords = [];
      state.lastEvent = null;
      dealPuzzle();
      return { type: 'started' };
    },

    /**
     * Press one vowel. If it is still hiding in the word, its leftmost hiding place is
     * restored and the press is a good one; restoring the last hiding place solves the
     * word. Any other vowel is a false lead: the trail cools and the streak breaks.
     */
    pressVowel(letter) {
      if (state.phase !== 'playing' || state.puzzle === null || !isVowel(letter)) return null;
      state.presses += 1;
      const slot = state.puzzle.slots.find((candidate) => candidate.stolen && !candidate.found && candidate.letter === letter);
      if (slot === undefined) {
        state.mistakes += 1;
        state.puzzle.mistakes += 1;
        state.streak = 0;
        state.timeLeft = Math.max(0, state.timeLeft - WRONG_PRESS_SECONDS);
        const event = { type: 'wrong', letter, secondsLost: WRONG_PRESS_SECONDS };
        state.lastEvent = event;
        if (state.timeLeft <= 0) state.phase = 'over';
        return event;
      }
      slot.found = true;
      state.goodPresses += 1;
      if (state.puzzle.slots.every((candidate) => candidate.found)) {
        const event = solvePuzzle();
        state.lastEvent = event;
        return event;
      }
      const event = { type: 'restored', letter };
      state.lastEvent = event;
      return event;
    },

    /** Buy back the leftmost hiding vowel for HINT_COST points: once per word. */
    useHint() {
      if (state.phase !== 'playing' || state.puzzle === null || state.puzzle.hintUsed) return null;
      const slot = state.puzzle.slots.find((candidate) => candidate.stolen && !candidate.found);
      if (slot === undefined) return null;
      state.puzzle.hintUsed = true;
      state.hintsUsed += 1;
      state.score = Math.max(0, state.score - HINT_COST);
      slot.found = true;
      slot.hinted = true;
      if (state.puzzle.slots.every((candidate) => candidate.found)) {
        const event = solvePuzzle();
        state.lastEvent = event;
        return event;
      }
      const event = { type: 'hinted', letter: slot.letter, cost: HINT_COST };
      state.lastEvent = event;
      return event;
    },

    /** Let this word go: the streak breaks, the next struck word is dealt. */
    skipWord() {
      if (state.phase !== 'playing' || state.puzzle === null) return null;
      const event = { type: 'skipped', word: state.puzzle.word };
      state.skipped += 1;
      state.streak = 0;
      state.lastEvent = event;
      dealPuzzle();
      return event;
    },

    /** Advance the clock; reaching zero ends the round. */
    tick(seconds) {
      if (state.phase !== 'playing') return null;
      state.timeLeft = Math.max(0, state.timeLeft - seconds);
      if (state.timeLeft <= 0) {
        state.phase = 'over';
        const event = { type: 'over' };
        state.lastEvent = event;
        return event;
      }
      return null;
    },

    /** Right vowel presses out of all vowel presses, as a percentage (100 before any press). */
    accuracy() {
      if (state.presses === 0) return 100;
      return Math.round((100 * state.goodPresses) / state.presses);
    },
  };

  return heist;
}
