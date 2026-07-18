# Region Rush

**Unit 8 · 7th Grade Texas History · Social Studies Skills**
TEKS **7.8A, 7.8B** (locate and compare the four Texas regions and their places
of importance) and **7.21A, 7.21B** (geographic tools). Built as the map-skills
review game — the warm-up twin of the Read the Map app: study there, rush here.

A solo, speed **map-drop** quiz: cities, rivers, landmarks, and facts fly onto
the screen one at a time, and every student drops each tile onto the Texas region
where it belongs — **Mountains and Basins, Great Plains, North Central Plains, or
Coastal Plains.** Twelve graded drops, four per round, three rounds. A 60-second
round timer and a 🔥 combo streak add energy but **never touch the grade** — the
score is simply drops correct ÷ 12, computed server-side.

It runs on the same shared **Socket.IO game engine** as Statehood Showdown,
Remember the Alamo, and the rest: a server-authoritative Node + Express +
Socket.IO backend and a thin React + Vite client, deployed as one Render web
service. **All session state lives in server memory — no database.** Ending a
session (or the idle sweep, or a Render spin-down) erases it. The teacher's PDF
is the only lasting record.

## What makes it different from the other quiz games

- It's a **map-drop**, not a multiple-choice-button quiz. Every one of the 28
  bank items has the **same four answers** — the four Texas regions, in one fixed
  canonical order, because they map to **fixed positions on the map**. So the
  forked `_quizGame.js` factory runs with two extra options:
  - `shuffleChoices: false` — `choiceIndex` maps 1:1 to a fixed region slot every
    question (the four regions never move).
  - `revealCategory: false` — the item's category **is** the correct region, so it
    is withheld from `currentPrompt` (shipping it would leak the answer). `resolve`
    returns the answer (`answerChoiceIndex` / `answerCategory`) **after** the drop,
    for the "glide to its true home" teaching flourish.
- **Interaction is tap-to-select-then-tap-to-place** (keyboard-, mouse-, and
  touch-accessible alike): pick up a tile, then tap the region it belongs to. A
  pointer/touch drag is layered on top as a nice-to-have; tap always works alone.
  Color is never the only signal — a placed region also shows a ✓/✗ mark, and on
  a miss the true home pulses with a ★.

## How it plays

- **A 28-item drag pool** across the four regions (7 / 6 / 6 / 9). Each match
  draws a fresh, **region-balanced 12** (3 from each), **interleaved** so a speed
  round mixes regions unpredictably.
- Each tile: the four regions are the answer, exactly one correct, one teaching
  sentence of feedback that shows after **every** drop (right or wrong) and always
  teaches the correct region.
- **Three between-round flash cards** teach before each round of four.
- **Endings** by accuracy: *Master Mapmaker* (≥75%), *Trail Scout* (42–74%),
  *Compass in Hand* (<42%), then the "One Texas, four faces" debrief.

## Project layout

```
server/          Shared Socket.IO engine + games/regionRush.js (+ forked _quizGame.js factory)
client/          React 18 + Vite (Datapad game view + RegionMap + CommandCenter)
assets/images/   place Higgsfield art here (also copy into client/public/assets/images)
render.yaml      Render web-service template
package.json     root: postinstall installs server/ + client/; build compiles client
```

The engine is single-role solo for this game (`sides: ['explorer']`): everyone
rushes the same map, so the class is one group. `server/src/games/_quizGame.js`
is a **forked** copy of the reusable factory, extended with the two options above
alongside the ones Statehood Showdown added (`questionsPerChapter`,
`orderedCategories`). Region Rush uses `questionsPerChapter: 4` (3 rounds × 4).

## The map (`client/src/components/shared/RegionMap.jsx`)

Inline SVG, **viewBox `0 0 820 760`**. The four region polygons are **shared with
"Read the Map: Four Regions"** (the Unit 8 study app this game is the warm-up twin
of) — lifted verbatim from that app's own post-deploy accuracy-audited geometry
(equirectangular projection documented in that app's `index.html`), so a student
recognizes the same region shapes in both apps. Re-verified independently here via
point-in-polygon against 15 real landmark coordinates before adoption. The
parchment backdrop at `assets/images/parchment-texture.jpg` (also copied to
`client/public/assets/images/parchment-texture.jpg`) is the **same shared asset**
Read the Map (and Border Dispute Map before it) uses — reused directly, not
regenerated. The 28 tiles reuse **6 line icons** (peak / city / canyon / river /
coast / fact) instead of 28 raster images.

If Read the Map's geometry is ever re-audited again, re-lift the polygons here too
— see `RegionMap.jsx`'s header comment for the exact source of truth and the
projection formula.

## Run locally

```bash
npm install          # cascades installs into server/ and client/
npm test             # server tests (scoring, content/balance, GameManager)
npm run build        # build the client into client/dist
npm start            # serve the whole app at http://localhost:4780
```

For hot-reload dev, run `npm run dev:server` and `npm run dev:client` in two
terminals (Vite proxies `/socket.io` to the server on :4780).

- **Students:** open the base URL. Enter the class code + a first name.
- **Teacher Command Center:** open the base URL with `#teacher`
  (e.g. `http://localhost:4780/#teacher`). Create a session (4-digit PIN),
  approve names, watch live status + class accuracy, download the PDF, End Session.

## Deploy (Render) & embed (Wix)

Deploy as a Render **Blueprint** (`region-rush`, free plan) synced from GitHub —
Render reads `render.yaml` automatically on every push and redeploys. In **Wix**:
embed the student URL on a public page; embed the **`#teacher`** URL on a
**password-protected** page (the in-app PIN is a second layer). Push to GitHub to
redeploy; hard-refresh clears the Wix iframe cache.

## Art

Images resolve through `client/public/assets/images/`. Missing files degrade to a
styled placeholder, so the game is playable art-or-no-art. Per the spec the art
budget is deliberately light: `parchment-texture.jpg` (shared with Read the Map
and Border Dispute Map — no new Higgsfield generation needed) and the reused tile
icons. No per-tile art is needed — the six SVG icons cover all 28 tiles.
