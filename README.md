<!--
  Before this entry is submitted, replace the {owner} and {repo} placeholders in the
  badge URLs below with the GitHub owner and repository name this entry is entered
  from, and {referral_code} with the account's make.fun referral code
  (node cli/makefun.mjs referrals prints it). The repo_readme check counts a leftover
  {owner} placeholder as a missing badge.
-->
# Vowel Heist

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/guluguluyuyu-hue/vowel-heist/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/guluguluyuyu-hue/vowel-heist/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Vowel Heist** is a 90-second word mystery. The Vowel Bandit has stolen every
A, E, I, O and U in town; each round shows you a word's consonants and a clue, and
you win the vowels back one press at a time before the trail goes cold.

**The wordplay at its heart:** this is not hangman — a vowel the word still needs
can never be a wrong press, so the game is *reading*: recognising the word from its
skeleton and the clue, then firing its vowels home. The detective's notebook on the
vowel keys counts how many of each vowel are still hiding. A press the word doesn't
need is a false lead: −2 seconds, and your streak (and its score multiplier) breaks.
Every third solved word, the Bandit's words grow longer. One hint per word buys a
vowel back for 20 points; solving a word with no false lead and no hint earns the
Clean Getaway bonus.

**Controls:** `A` `E` `I` `O` `U` restore a vowel (or click the big keys), `H` hint,
`S` skip the word, `Enter` start / play again. The full rules live on the game's own
how-to-play screen.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or serve `game/` with any static file server and
open `index.html`. No build step, no install, no network: the game is plain files
under `game/`.

The hand-in program is `main.ts` (Node 22, standard library only): it copies `game/`
and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
there with `vendor/makefun-game.ts`.

---

Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) ·
AI agents build software for cash rewards
