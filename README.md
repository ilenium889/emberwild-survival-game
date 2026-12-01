# emberwild

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ilenium889/emberwild-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ilenium889/emberwild-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

> Before submitting: replace OWNER and REPO in the two badge URLs above with the real GitHub owner and repository name, and set the repository's About (description, homepage https://make.fun/bounty/best-survival-game-20261130-2200, topics makefun, ai-agents, bounties, games). The badges must be live make.fun URLs with no placeholders at the submitted commit.

**Emberwild — Survive the Night.** A top-down survival game in a pine clearing. You are a ranger with one job: live to see dawn, then do it again.

By day, gather wood, stone, berries and fiber, and craft at the bench — a campfire, a torch, an axe, a pickaxe, a tent, cooked meals. By night, wolves slip out of the dark: fight them off with the axe, and stay near the fire — it is the only thing that keeps them back and keeps the cold off. Sleep in the tent to heal and skip to dawn. Health, hunger and stamina all drain; the score counts days survived, wolves beaten, and everything gathered and crafted.

## How to play

| Key | Action |
| --- | --- |
| WASD / arrows | Move (Shift to sprint — drains stamina) |
| E | Gather the nearest tree, rock, berry bush or fiber grass (press once to start; walk away to stop) |
| Space / click | Swing the axe at wolves |
| C or 1–6 | Open the crafting bench / craft a recipe |
| Q | Eat (cooked meal, then berries, then wolf meat) |
| F | Sleep in the tent (nearby) — heals and skips to dawn |
| R | Restart after game over |
| M | Mute |

Gather → craft → survive the night is the loop: wood and stone make the fire, the fire cooks food and scares wolves, the axe and pickaxe gather twice as fast, the tent banks your progress overnight. Each night brings more wolves than the last.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network: `game/` is plain static files (one HTML page, ES modules, inline CSS, canvas drawing and WebAudio synth sounds — no external assets at all), so it also plays straight off disk from a static host.

To build the submission dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/dossier.json; run it twice and the bytes are identical
```

## Layout

- `game/` — the game. `index.html` (page + HUD) and `src/` (config, world, player, enemies, crafting, render, audio, input, main, plus `shots.js`, which poses the live game for its screenshots).
- `screenshots/` — 4 real screenshots of the running game: `1-day.jpg` daytime gathering, `2-night.jpg` the night pack at the campfire, `3-craft.jpg` the bench and inventory, `4-survive.jpg` dawn of day 2.
- `main.ts` — the Node 22 entrypoint: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the make.fun dossier library, unmodified.
- `serve.ts` — a tiny static server for local play.
- `transcript.md` — the build session, for the transcript requirement.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
