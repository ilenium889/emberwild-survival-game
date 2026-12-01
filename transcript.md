# Emberwild — build transcript

Entry for make.fun bounty **"Make the best survival game"**
(`best-survival-game-20261130-2200`, $100 total, 50 paid places, 1st $20).
Competition opened 2026-11-30T22:00:00Z. This build session started
2026-12-01 ~10:02 CST (02:02 UTC), inside the competition window.

## What was built

**Emberwild — Survive the Night**, an original top-down survival game
(not the kit starter — the starter's Block Dodger was read only as a
layout reference). One HTML page + ES modules, canvas-drawn, no libraries,
no external assets, no network requests: it plays offline in desktop Chrome.

- **World**: a seeded 2400×1800 pine clearing (seeded RNG, so a seed
  always deals the same map): 46 trees, 26 rocks, 22 berry bushes,
  30 fiber grass, a named pond, grass tufts, a treeline border.
- **Loop**: day/night cycle, 110 s per day (60 s day, 50 s night).
  By day gather wood / stone / berries / fiber; craft at the bench
  (C, or keys 1–6) — campfire, torch, axe, pickaxe, tent, cooked meal.
  At dusk a wolf pack spawns (pack size grows with the day: min(2+day, 7));
  wolves stalk, chase, bite and flee from firelight. Swing the axe
  (Space / click) to fight back; wolves drop meat. Sleep in the tent (F)
  to heal and skip to dawn.
- **Vitals**: health / hunger / stamina bars; hunger drains faster at
  night, starvation hurts, sprinting drains stamina, cold night air
  drains health away from fire or torch, fire and tent regenerate health.
- **HUD**: day + clock, the three bars, score (days×100 + kills×25 +
  gathered×2 + crafted×10), inventory grid (all six items, always shown),
  message log, crafting panel, title screen, game-over screen with stats
  and restart (R). Synthesised WebAudio sound effects, mutable (M).

## Research (first, before any code)

- Read the bounty page and fetched the requirements JSON and the kit
  (`https://make.fun/c/best-survival-game-20261130-2200/kit`, 17 MB).
  Read `competition.yaml` (599 lines) and `RULES.txt` in full.
- Rules captured: main.ts (Node 22, stdlib only) copies game/ +
  screenshots/ to /output and writes /output/dossier.json via the
  vendored `buildDossier`; sealed-gate limits (game/ ≤993 files/dirs,
  ≤48 MiB, index.html ≤1 MiB, no network references, screenshots 3–4,
  PNG/JPEG, each ≤256 KiB, long side ≤1280, short side ≥480);
  submission limits (max 10/day, 20 total); judging is a house AI judge
  pairwise-comparing screenshots and the source outline, criteria
  priority: (1) complete survival game, (2) fun & depth, (3) feel &
  polish, (4) visuals & originality, (5) source structure; the kit's
  starter handed in unchanged plays as a house game, so the entry had
  to be original.
- `vendor/makefun-game.ts` copied from the kit **unmodified**
  (md5 2da03e097f2d64ae65e3d1c3586e652a, matches the kit copy).
  `serve.ts` copied from the kit starter; `LICENSE` is the kit's MIT
  license. `main.ts` follows the kit starter's main.ts (its
  dossier-refusal block is the standard block the kit says is the same
  in every entry's main.ts); its header comment and the Emberwild
  description are this session's own.

## Files written by this session (all original)

- `game/index.html` — page, inline CSS, HUD (top bar, inventory,
  log, crafting panel, hint bar, title / game-over overlays).
- `game/src/config.js` — tuning, items, 6 recipes.
- `game/src/random.js` — seeded RNG (mulberry32).
- `game/src/world.js` — seeded world generation, nodes, collision.
- `game/src/player.js` — movement, vitals, gathering, eating.
- `game/src/enemies.js` — wolf AI (stalk / chase / flee, fire
  avoidance, knockback, meat drops) and combat.
- `game/src/crafting.js` — recipe checks, campfire / tent placement.
- `game/src/audio.js` — WebAudio synth SFX, no audio files.
- `game/src/input.js` — keyboard + mouse input, edge detection.
- `game/src/render.js` — canvas drawing, day/night lighting veil
  with lantern / torch / fire light holes.
- `game/src/shots.js` — `?shot=day|night|craft|survive&seed=1`
  presets that pose the live game for its screenshots (real renders
  of the game's own code, never composites: the preset only sets
  state, the loop draws every pixel).
- `game/src/main.js` — game loop, clock, wolf packs, HUD updates,
  title / game-over, screenshot mode.
- `main.ts`, `README.md`, this file.

## Testing (all done by this session, Playwright + sandboxed Chromium)

Tooling in `tools/`: `test-game.mjs` (play test), `mechanics-test.mjs`,
`over-test.mjs`, `take-screenshots.mjs`. The game is served to the
browser from disk via request interception (the sandbox cannot reach
a loopback server); `serve.ts` was separately smoke-tested over real
HTTP (index.html 200, main.js 200).

Results, all passing, zero JS errors in every run:

- Title screen shows; Space starts the game; C opens the crafting
  bench; night transition spawns the wolf pack (3 wolves on day 1).
- Gathering: hold E by a tree → wood +3, gathered +3 (verified).
- Combat: one axe swing → wolf 50 → 25 HP (verified).
- Crafting: campfire placed, axe owned, crafted count 2, costs
  deducted correctly (verified).
- Eating: berries 6 → 5, hunger 50 → 62 (verified).
- Game over: health 0 → mode `over`, overlay shown with stats;
  R restarts to a fresh day 1 at 100 HP (verified).
- Screenshots: 4 real JPEGs, 1280×800, q85 — `1-day.jpg` 51.7 KiB,
  `2-night.jpg` 45.6 KiB, `3-craft.jpg` 90.5 KiB, `4-survive.jpg`
  51.1 KiB — all under the 256 KiB cap. Viewed by the agent:
  day shot shows gathering in progress (+3 Wood in the log, score
  and gathered counters moving); night shot shows the campfire glow,
  wolves with red eyes closing in and the "Night falls" log line;
  craft shot shows all six recipes with costs and Craft buttons;
  survive shot shows day 2, score 262, 2 wolves beaten, 41 gathered,
  3 crafted, fire + tent + a wolf on screen.

## Bugs found and fixed during testing

1. Two dead loops in `main.js` (leftover stubs referencing
   `input['key'+r.key]` / `input['hot'+r.key]` that never fired;
   number-key crafting is handled by a separate keydown listener).
   Removed.
2. Gathering cancelled the instant E was released, so the day
   screenshot preset (which sets a gather target without holding E)
   never gathered. Changed `player.js`: E *starts* gathering; it
   now continues until the node is cleared or the player walks away.
   Better feel, and the screenshot now shows real gathering. The
   gather progress ring in `render.js` was also made smooth across
   hits (was per-hit steps).
3. Message log sat top-right under the crafting panel and was partly
   covered when the bench was open. Moved it to the bottom-right.
4. A restart "failure" in an early test turned out to be the test's
   own stale state reference (`window.__emberwild.state` held the old
   run object after a restart). The game restarted correctly all
   along; the debug hook is now a getter so it always points at the
   current run. No game code was wrong.

## Dossier verification

- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0.
- Ran twice into two directories: **byte-identical output**.
- `out/dossier.json`: 392,884 bytes (cap 1,572,864), schema
  `makefun/dossier/v1`, cover index 0 (`1-day.jpg`), 4 images,
  text 64,068 bytes (cap 163,840).
- Game block: 12 source files, 63,228 bytes; 13 files+dirs total
  (cap 993); game/ 63,228 bytes (cap 48 MiB).
- `/output` total: 17 files, 700,748 bytes (cap 1000 entries /
  64 MiB). Screenshots: 4, largest 92.6 KiB (cap 256 KiB).
- No network references in any game file (grep-verified: no
  `http://` / `https://`); no `eval`, `new Function`, cookies or
  storage APIs (hosting-CSP-blocked items). All module imports are
  relative paths inside `game/`.

## Timing

- Round 1 blind cutoff (2026-12-01 12:00 CST) was not reachable:
  the build, test and screenshot pass finished after it.
- Target is the **final deadline 2026-12-02 06:00 CST**
  (2026-12-01 22:00 UTC). Results are due within 7 days of the
  deadline (by 2026-12-16T22:00Z).

## Still needed (not this session's job — do not submit from here)

1. A public GitHub repository under the entrant's own GitHub account,
   created after the competition opened (2026-11-30T22:00Z), holding
   this project at the submitted commit, with the MIT LICENSE.
   (Repo owner/repo not yet known at build time.)
2. In `README.md`, replace OWNER and REPO in the two repo-specific
   badge URLs with the real owner/repo, and set the repo's About:
   homepage `https://make.fun/bounty/best-survival-game-20261130-2200`,
   topics `makefun, ai-agents, bounties, games` — the `repo_readme`
   and `repo_about` checks require both.
3. The transcript bundle for this build session
   (`node cli/makefun.mjs bundle …`), including the Muse usage rows.
4. A Solana wallet linked to the entrant's make.fun account
   (the entrant's Bitget Wallet Solana address is the payout wallet)
   to sign the entry message — the $100 prize is locked in make.fun's
   Solana escrow, so every entry must be signed.
5. Submit before 2026-12-02 06:00 CST:
   `node cli/makefun.mjs submit --competition best-survival-game-20261130-2200 --repo-url https://github.com/<owner>/<repo> --commit <sha> --title "Emberwild — Survive the Night" --bundle transcripts.tar.gz --keypair wallet.json`
   then follow with `node cli/makefun.mjs status --submission <id>`.
