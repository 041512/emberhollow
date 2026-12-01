[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/041512/emberhollow/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/041512/emberhollow/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberhollow — Last Light of the Hollow

An original 2D top-down pixel-art survival game for the make.fun bounty
"Make the best survival game" ($100 in USDC).

You are Ash, the Emberkeeper, in a misty valley. Survive 5 nights — at dawn
of Day 6, you win. Days are for gathering and building; nights are for
holding the light against the shadow-wolves.

**Play it:** open `game/index.html` in a desktop browser. No network, no
build step, no libraries. Deterministic with `?seed=N`.

## How it plays

- **Gather** — hold **E** near trees (wood + fiber), rocks (stone), bushes
  (berry + fiber). Nodes regrow after 45 s.
- **Build** — keys **1–6** + click to place: Campfire, Palisade, Torch, Spike
  trap, Shelter, Moon Lantern. Right-click / Esc cancels, ghost preview
  shows the spot.
- **Survive the night** — shadow-wolves spawn after dark, hunt you and chew
  through palisades. They fear bright firelight and are pushed back by
  Moon Lanterns.
- **Tame a wolf** — walk up to a shadow-wolf and press **F** (costs 1 berry).
  A tamed wolf wears an amber collar, follows you, fights wild wolves, and
  stays after dawn.
- **Moonflowers** — at dusk, glowing moonflowers bloom. Gather them at night
  for moonpetals; moonpetals build Moon Lanterns. From night 3, an **Alpha
  wolf** (gold crown) appears and drops 3 moonpetals.
- **Stay alive** — Health and Hunger bars at the top. **Q** eats a berry,
  **Space** / click swings the axe, fire and shelter heal you.
  **P** pauses, **M** mutes, **Enter** starts / restarts.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, canvas, HUD containers |
| `game/src/config.js` | Tuning: costs, timings, spawn rules |
| `game/src/random.js` | Seeded RNG (mulberry32) |
| `game/src/world.js` | World state, gathering, building, wolves, taming, moonflowers |
| `game/src/render.js` | Canvas renderer, day/night light, HUD |
| `game/src/sprites.js` | Pixel-art sprite maps (Soul-Knight-style) |
| `game/src/input.js` | Keyboard / mouse input |
| `game/src/audio.js` | Synthesized WebAudio sounds |
| `game/src/shots.js` | Staged screenshot scenes (`?shot=day\|gather\|night\|build`) |
| `game/src/main.js` | Game loop, wiring |

## Verified

- 12/12 headless playtests pass against the shipped code (movement,
  gathering, building, taming, moonflower harvest, wolf combat, pause,
  and a full run to the Day 6 win).
- Screenshots in `screenshots/` are real renders of the game code
  (day, gathering, night with the Alpha wolf and a tamed ally, building).
