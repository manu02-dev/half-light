# HALF-LIGHT — Overkill Edition contract

This file is the single source of truth for the v2 expansion. Every worker owns only the files listed for it. Do not edit another worker's files. If something in a file you do not own must change, report it to the lead instead.

The game is a static site: plain HTML, CSS and classic `<script>` files (no ES modules, no bundler required at runtime). It must keep working when opened from a static file server.

## 1. File ownership

| Owner | Files |
| --- | --- |
| **Lead** | `docs/OVERKILL_CONTRACT.md`, `site-worker.js`, `site-manifest.json`, `site-id.txt`, `.github/workflows/sync-live.yml`, `.sync/trigger`, final integration |
| **Core** | `index.html`, `js/data.js`, `js/engine.js`, `js/flow.js`, `styles.css`, `styles-game.css`, `styles-cards.css`, `styles-overlays.css`, `styles-extra.css`, new `styles-meta.css` |
| **Expansion** | `js/expansion.js`, `js/art-expansion.js`, `styles-expansion.css` |
| **Codex** | `js/codex.js`, `styles-codex.css` |
| **Atmosphere** | `js/atmosphere.js`, `styles-atmosphere.css` |
| **PWA / Ops** | `manifest.webmanifest`, `sw.js`, `js/pwa.js`, `assets/icons/*`, `scripts/*`, `package.json`, `package-lock.json`, `.gitignore`, `README.md`, `.github/workflows/ci.yml` |
| **QA (wave 2)** | `tests/*` |

The lead rebuilds `dist/` and deploys. Workers never edit `dist/` or run deploys.

## 2. Script and style load order (Core adds these to `index.html`)

CSS, in this order:

1. `styles.css`
2. `styles-game.css`
3. `styles-cards.css`
4. `styles-overlays.css`
5. `styles-extra.css`
6. `styles-expansion.css`
7. `styles-codex.css`
8. `styles-atmosphere.css`
9. `styles-meta.css`

JS, in this order (all classic scripts, all `defer` or all at end of body — keep the existing pattern):

1. `js/data.js`
2. `js/art.js`
3. `js/expansion.js`
4. `js/art-expansion.js`
5. `js/fx.js`
6. `js/engine.js`
7. `js/flow.js`
8. `js/codex.js`
9. `js/atmosphere.js`
10. `js/pwa.js`

Core also adds in `<head>`: `<link rel="manifest" href="manifest.webmanifest">` and `<link rel="apple-touch-icon" href="assets/icons/icon-192.png">`. PWA/Ops must create those files.

## 3. Expansion data (`window.HL_EXPANSION`)

`js/expansion.js` sets `window.HL_EXPANSION` to:

```js
{
  cards: {
    // id: { name, cost, icon, rare, flavor, dawn: {...}, dusk: {...} }
  },
  enemies: [
    // full enemy objects, same shape as ENEMIES in js/data.js
  ],
  boons: [
    // { id, name, icon, desc, flavor }
  ],
  icons: {
    // iconName: '<svg inner markup>'  (paths only, no outer <svg>)
  }
}
```

`js/art-expansion.js` adds `ART.glasswright` (an SVG string, same style and viewBox as `ART.mire`, `ART.choir`, `ART.king`) and may add `ICON_PATHS` entries for the new icons. It must not overwrite existing `ART` entries.

Core merges `HL_EXPANSION.cards` into `CARDS`, appends `HL_EXPANSION.enemies` before the final boss, merges `HL_EXPANSION.icons` into `ICON_PATHS`, and exposes `BOONS` (array) globally. Core must tolerate `HL_EXPANSION` being absent.

### 3.1 New cards (exact ids and effects)

Effects use the same shape as existing cards in `js/data.js`. `dmg`, `block`, `heal`, `draw`, `tilt`, `weak`, `hush`, `energy` are the existing keys. New keys Core must support: `energy` (gain Light, cap 9), `dawnDamageBonus` (this turn, Dawn halves deal +N damage), `duskWeakBonus` (this turn, Dusk halves apply +N Weak), `doubleTilt` (this card's tilt is applied twice), `echo` (next card played this turn is played twice; second play costs 0 and does not re-trigger echo), `purge` (remove this card from the deck for the rest of the run after it resolves).

| id | name | cost | rare | icon | dawn | dusk |
| --- | --- | --- | --- | --- | --- | --- |
| `aurora` | Aurora | 1 | no | `aurora` | dmg 5, tilt +1 | block 5, tilt -1 |
| `prism` | Prism | 1 | no | `prism` | dmg 4, draw 1 | weak 1, draw 1 |
| `meridian` | Meridian | 2 | yes | `meridian` | dmg 12, tilt +2 | block 12, tilt -2 |
| `penumbra` | Penumbra | 1 | no | `penumbra` | block 6, weak 1 | dmg 6, hush |
| `zenith` | Zenith | 2 | yes | `zenith` | dmg 9, energy 1 | block 9, heal 3 |
| `umbra` | Umbra | 0 | yes | `umbra` | dmg 3, tilt +1 | weak 1, tilt -1 |

Flavor text is owned by Expansion. Core owns the mechanical numbers; if balance testing requires a change, Core changes it and reports it.

### 3.2 New foe: The Glasswright

Expansion defines the full object in `HL_EXPANSION.enemies`. Use this as the starting point (Core may tune numbers after bot runs and reports changes):

```js
{
  id: 'glasswright',
  numeral: 'III',
  name: 'The Glasswright',
  short: 'Glasswright',
  hp: 68,
  epithet: 'Every shard is a small, sharp dawn',
  intro: 'Light catches on a thousand edges. None of them are kind.',
  fallLine: 'The Glasswright shatters into a quiet rain of light.',
  pattern: [
    { name: 'Shardfall', dmg: 6, hits: 2 },
    { name: 'Mirror Ward', block: 12, tilt: 1 },
    { name: 'Prism Cut', dmg: 16 },
    { name: 'Refract', hush: true, block: 8 },
    { name: 'Shatter', dmg: 20 }
  ]
}
```

Core renumbers the final boss to `IV` and may raise its HP to 100 for the 4-foe run. Core must keep the existing `mire` and `choir` ids unchanged.

### 3.3 Boons (8, chosen at run start)

Core implements the effects. Expansion owns names, icons, descriptions and flavor. Exact ids and effects:

| id | name | effect |
| --- | --- | --- |
| `sunstone` | Sunstone | Dawn halves deal +2 damage. |
| `moonwell` | Moonwell | Dusk halves grant +2 Ward. |
| `twinflame` | Twinflame | Start each battle with 1 extra Light on turn 1. |
| `horizon` | Horizon Walker | Start each battle with Horizon at +1 (toward Daybreak). |
| `emberheart` | Emberheart | Max HP +8 and heal 8 when the boon is chosen. |
| `lantern` | Lantern | Draw 1 extra card at the start of each turn. |
| `thorn` | Thornwake | The first time each battle you would drop to 0 HP or below, survive at 1 HP. |
| `echo` | Echo | The first card you play each turn is echoed (played twice). |

`emberheart` applies immediately when chosen. `thorn` triggers once per battle. `echo` does not echo a card that is already an echo copy. Boons apply in all modes. In Nightmare, the player still picks one boon.

## 4. Modes and run flow (Core)

- **Voyage** — the normal 4-foe run: Mire → Choir → Glasswright → Hollow King. Heal 10 between battles (existing `HEAL_BETWEEN`). Reward pick after each of the first three foes.
- **Nightmare** — same 4 foes, but enemies have +25% HP (rounded up) and deal +25% damage (rounded up), and healing between battles is 5 instead of 10. Unlocked after the first Voyage win (`halfLightBest.wins > 0` or `halfLightNightmareUnlocked`). The title screen shows a locked label until then.
- **Daily Run** — Voyage rules with a deterministic seed from the UTC date `YYYY-MM-DD`. The same date gives the same starter shuffle, reward offers, and enemy pattern start (enemy patterns start at index 0; shuffle is seeded). Store the best daily result for that date in `halfLightDailyBest` as `{ date, hp, turns, won }`. The title screen shows the date. A Daily Run does not overwrite the normal best-run record or the save slot.
- **Save / Continue** — after each battle win (and after reward choice) save a JSON snapshot to `localStorage` key `halfLightSave`. Snapshot must include everything needed to resume at the next battle: mode, boon, deck ids, hp, maxHp, foe index, seed, daily date, cardsPlayed, turns, omens, daybreaks, nightfalls, and any purge list. Title screen shows **Continue Run** only when a valid save exists. Starting a new run overwrites the save. Losing or winning clears it. Nightmare and Daily runs are not saved (or may be saved; Core decides, but Voyage must be saved). Corrupt save data must be ignored and removed.
- **Purging** — `purge` removes the card from the deck after it resolves. If the card is in hand, it is removed from hand; if it is in the draw or discard pile, remove it there too. It must not appear in future battles or rewards.

### 4.1 Title screen buttons (Core)

- **Begin** — starts Voyage and opens the Boon overlay.
- **Continue Run** — shown only when a valid save exists.
- **Nightmare** — starts Nightmare; locked until a Voyage win.
- **Daily Run — <date>** — starts Daily.
- **Codex** — injected by the Codex worker; Core must not create it.
- Existing Help and Sound controls stay.

Core owns the Boon overlay markup and styles (`styles-meta.css` is fine). It shows the 8 boons as a grid of buttons with icon, name, description and flavor. Clicking one calls `chooseBoon(index)` and starts the first battle.

### 4.2 Debug API (`window.__halfLight`)

Keep every existing field and function. Add:

- `startRun(options)`:
  - no arguments → Voyage, no boon, first battle immediately (keeps old tests working).
  - `{ mode: 'voyage' | 'nightmare' | 'daily', boonId }` → if `boonId` is a valid boon id, apply it and start the first battle immediately. If `boonId` is `'none'`, no boon. If `boonId` is omitted, show the Boon overlay and stop on screen `'boon'`.
  - `{ mode: 'daily', date: 'YYYY-MM-DD' }` → optional date override for tests.
- `chooseBoon(index)` — choose a boon from the open Boon overlay.
- `continueRun()` — resume from save; returns true/false.
- `hasSave()` — boolean.
- `clearSave()`.
- `getDailyDate()` — UTC `YYYY-MM-DD`.
- `BOONS` — the boon array.
- `state` — existing state plus `mode`, `boon`, `seed`, `dailyDate`, `screen` (may be `'boon'`), `cardsPlayed`, `turns`, `omens`, `daybreaks`, `nightfalls`, `purged`.

`state.screen` values: `'title'`, `'boon'`, `'battle'`, `'reward'`, `'end'`. Existing screens must keep working.

## 5. Events (Core dispatches, Codex and Atmosphere listen)

Core dispatches `new CustomEvent('half-light:event', { detail })` on `document` at these moments:

| `detail.type` | Extra fields |
| --- | --- |
| `run-start` | `mode`, `boon` (id or null), `dailyDate` (or null) |
| `boon-chosen` | `id` |
| `foe-seen` | `id` |
| `card-played` | `id`, `side` (`'dawn'` or `'dusk'`) |
| `card-added` | `id` |
| `omen` | `kind` (`'daybreak'` or `'nightfall'`) |
| `foe-felled` | `id` |
| `run-end` | `won`, `mode`, `hp`, `turns`, `cardsPlayed`, `omens`, `daybreaks`, `nightfalls`, `boon`, `dailyDate`, `foesFelled` (array of ids) |

Dispatch after the state change is applied. Listeners must never throw into Core's flow; wrap handler bodies in `try/catch`.

## 6. Storage keys

| Key | Owner | Shape |
| --- | --- | --- |
| `halfLightBest` | Core | existing best-run object |
| `halfLightSound` | Core | existing sound flag |
| `halfLightSave` | Core | run snapshot |
| `halfLightNightmareUnlocked` | Core | `'1'` when unlocked |
| `halfLightDailyBest` | Core | `{ date, hp, turns, won }` |
| `halfLightCodex` | Codex | `{ cards: {id:true}, foes: {id:true}, boons: {id:true} }` |
| `halfLightAchievements` | Codex | `{ unlocked: { id: timestamp } }` |
| `halfLightStats` | Codex | `{ runs, wins, losses, cardsPlayed, daybreaks, nightfalls, omens, foesFelled, bestTurns, dailyRuns }` |

All storage access must be wrapped in `try/catch` (private mode / quota).

## 7. Codex worker

Owns `js/codex.js` and `styles-codex.css`.

- Adds a **Codex** button to the title screen actions (inject it into the title actions container; find it by id `title-actions` or the existing `.title-actions`). Core must give the title actions container `id="title-actions"`.
- Codex overlay with three tabs: **Cards**, **Foes**, **Boons**, plus an **Achievements** section. Cards show both halves and flavor; locked cards show a silhouette/`???` until seen. Foes show art, epithet, HP and pattern names; locked foes show `???`. Boons show icon, name, description and flavor; locked boons show `???`.
- Unseen items are recorded on `foe-seen`, `card-played`, `card-added`, `boon-chosen`, and at `run-start` for the chosen boon. Seen items persist in `halfLightCodex`.
- Achievements (at least 10), checked from `run-end`, `omen`, `card-played`, `foe-felled` and stats. Examples: first win, win with each boon? (too many — pick a few), win Nightmare, win Daily, win without dropping below 20 HP, trigger 3 Daybreaks in one run, trigger 3 Nightfalls in one run, play 20 cards in one run, defeat all 4 foes, win in 12 turns or fewer, play a card on both sides in one turn? (Core does not emit turn info; use available events). Keep every achievement checkable from the event payloads and stats above. Show unlocked/locked state and a toast when one unlocks (use `showToast` if available).
- Exposes `window.HalfLightCodex = { open, close, isOpen, refresh }`.
- Must work when opened from the title screen and from the end screen (add a Codex button to the end screen too, or make the title Codex button reachable from end; simplest: inject a Codex button into `#end-actions` if present).
- Keyboard: `Escape` closes the overlay. Do not break existing keyboard handlers; stop propagation only while the Codex is open.
- No external assets. Use existing `icon()`/`miniIcon()` and `ART` when available; fall back to text if not.

## 8. Atmosphere worker

Owns `js/atmosphere.js` and `styles-atmosphere.css`.

- Adaptive visuals: a fixed, `pointer-events:none` layer with a vignette and subtle tint that shifts with the Horizon value and enemy HP. Read `window.__halfLight.state` on a light interval (500ms) and on `half-light:event`. Daybreak = warm gold glow, Nightfall = deep violet/indigo, neutral = balanced. Keep it subtle and performant (CSS variables on `document.documentElement`, no layout thrash).
- Omen flash: on `omen` event, add a short class for a 600ms flash. Respect `prefers-reduced-motion`.
- Adaptive audio: a second, very quiet ambient layer that changes with Horizon. Use the existing `Sound` object (`Sound.ctx`, `Sound.master`, `Sound.enabled`) if present. Never create a second `AudioContext`. If `Sound` is missing or disabled, do nothing. Start only after the first user gesture (the existing sound toggle or first click). Keep gain low (≤ 0.05) and node count small. Clean up on page hide.
- Must not throw if `window.__halfLight` or `Sound` is absent. Wrap everything in `try/catch`.
- Exposes `window.HalfLightAtmosphere = { refresh }` (optional).

## 9. PWA / Ops worker

Owns the files listed in section 1.

- `manifest.webmanifest`: name "HALF-LIGHT", short_name "Half-Light", start_url `./index.html` (or `./`), display `standalone`, background `#0b0a1a`, theme `#0b0a1a`, icons 192 and 512 (PNG, maskable where possible). Create the PNG icons in `assets/icons/` (generate them with a small Node script or Python/PIL; no external downloads). They should look like the game: a split sun/moon disc on a dark violet sky.
- `sw.js`: cache-first for the app shell, network-first with cache fallback for navigation. Version the cache (`half-light-v2-...`). Precache the full public file list (same allowlist as the build). Skip waiting on `message` `{type:'SKIP_WAITING'}`. Do not cache non-GET or cross-origin requests. Must not break the dev server when the service worker is not registered.
- `js/pwa.js`: register `sw.js` only when `location.protocol` is `https:` or hostname is `localhost`/`127.0.0.1`. Handle updates quietly (no blocking prompts). Show a small "Update ready — reload" toast/button only when a new worker is waiting. Must not throw if service workers are unsupported.
- `scripts/build.mjs`: clean `dist/`, copy the public allowlist, write `dist/file-manifest.json` as a JSON array of public paths (no leading slash, no `file-manifest.json` itself). Allowlist: `index.html`, `styles*.css`, `js/*.js`, `assets/fonts/*.woff2`, `assets/icons/*`, `manifest.webmanifest`, `sw.js`. Must fail loudly if a required file is missing. Also verify every local `src`/`href` in `index.html` exists in `dist/` and print a summary.
- `scripts/fetch-fonts.mjs`: download the four woff2 fonts from Google Fonts (same families as the current CSS: Cinzel, Cormorant Garamond regular + italic, Outfit) into `assets/fonts/`. Keep it idempotent. Do not run it if fonts already exist unless `--force`.
- `scripts/serve.mjs`: tiny static server for `dist/` on port `4173` (env `PORT` overrides), correct MIME types, no caching headers. Used by tests and local dev.
- `package.json`: `"type": "module"`, scripts `build`, `fonts`, `serve`, `test` (`node tests/run-tests.mjs`), devDependency `playwright` at `1.66.1`. Generate `package-lock.json` with `npm install --package-lock-only` (do not commit `node_modules`).
- `.gitignore`: `node_modules/`, `dist/`, `.DS_Store`, `*.log`, `test-results/`, `playwright-report/`.
- `README.md`: replace the auto-init README. Include: what the game is, live link `https://half-light-afx83y-preview.freebuff.site/`, features (two-sided cards, Horizon, 4 foes, 6 new cards, 8 boons, Nightmare, Daily, save/continue, Codex, achievements, PWA/offline, adaptive atmosphere), how to play (controls, keyboard), local development (`npm install`, `npm run serve`, `npm run build`, `npm test`), project structure, deployment notes (static site; `dist/` is the deployable folder), credits (fonts via Google Fonts, MIT license), and a short "built with a worker swarm" note. Keep it readable and accurate; do not invent features that do not exist.
- `.github/workflows/ci.yml`: on push and pull_request to `main`. Steps: checkout, setup-node 22 with npm cache, `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `npm test`. Keep it a single job. Do not touch `sync-live.yml`.
- Do not edit `index.html`, `js/data.js`, `js/engine.js`, `js/flow.js`, CSS owned by others, or any expansion/codex/atmosphere file.

## 10. QA worker (wave 2)

Owns `tests/*`. Uses Playwright (from `node_modules`) and starts `scripts/serve.mjs` on a free port (or spawns it on `4173`). Tests run against `dist/` after `npm run build`. Cover at minimum:

- Title loads, no console errors, no failed requests.
- Begin → Boon overlay shows 8 boons → choosing one starts battle with the boon applied.
- Each new card's Dawn and Dusk effects (use `window.__halfLight` to set up state; `?fast=1`).
- Glasswright appears as foe 3 and its pattern works (including Hush and tilt).
- Boons: sunstone, moonwell, twinflame, horizon, emberheart, lantern, thorn, echo.
- Nightmare: locked before first win, unlocked after a win, +25% stats and heal 5.
- Daily: same date gives same shuffle/rewards; different date differs; daily best stored separately.
- Save/continue: win a battle, reload, Continue resumes at next foe with deck/HP/boon intact; corrupt save is ignored.
- Purge: `umbra` is removed from the deck after it resolves and does not come back.
- Codex: opens, tabs work, seen items recorded, achievements unlock and persist.
- PWA: manifest is served, service worker registers on localhost, offline reload works after first load (optional if flaky; mark skip with a reason).
- Mobile layout at 390×844: no horizontal overflow, title and battle usable.
- Existing v1 rules still pass: Horizon thresholds, Weak cap, Hush, enemy Ward reset, help modal, sound toggle, keyboard shortcuts.

Tests must be deterministic and finish in under ~2 minutes. Print a clear pass/fail summary and exit non-zero on failure. Do not edit game files; report failures to the lead with the exact assertion and console output.

## 11. Integration rules

- No external network requests at runtime except none (fonts are local; no CDNs).
- No frameworks, no build step needed to run the site.
- Keep all existing v1 behavior and debug API working.
- Every new file must be listed in the build allowlist (PWA/Ops owns the allowlist; if a new file is added after PWA/Ops finishes, the lead updates `scripts/build.mjs`).
- Report back: files changed, what you tested, what you could not test, and any contract deviations.
