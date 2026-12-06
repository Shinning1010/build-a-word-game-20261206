# build-a-word-game-20261206

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Shinning1010/build-a-word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Shinning1010/build-a-word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**HOLLOW — a word game of burning letters.** Every word has lost its vowels: the consonants stay, and you fill the gaps from a shared pyre of letters that only ever shrinks. Each correct vowel burns that letter out of the pyre for good; each wrong one costs a try, and three wrong burn the whole word — the pot, the chain, and a spark go with it. Every word must start with the last letter of the word before, and the chain multiplies your pot ×1 → ×4. Press Enter to SEAL & BANK and keep it, or wait one word longer and risk it all. Three hearths (KINDLING, FLARE, WILDFIRE), four words each, three sparks, a 620-word hand-built lexicon, and words with no vowels at all that pay +20 on sight.

Pure static browser game: `game/` is plain HTML + CSS + ES modules, no library, no network, no build step. Deterministic seeded RNG (mulberry32, seed 1042) — the four screenshots are real rendered scenes of one scripted run, staged through the same rules the live game uses.

## Run it

```sh
node serve.ts
# then open http://localhost:8080  (or http://localhost:8080/?seed=1042)
# screenshot scenes: /?shot=play|rules|seal|done&seed=1042
# hand-in: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: click the glowing vowel keys or press A E I O U; Enter seals the chain; H opens the rules; R restarts after a run. No undo — a wrong vowel is a wrong vowel.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jaqq7zpk&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
