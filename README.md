# HALF-LIGHT

**A small card battler about two skies. Every card is two choices; every choice bends the horizon.**

Play in your browser: **https://half-light-afx83y-preview.freebuff.site/**

HALF-LIGHT is a complete, dependency-free browser game. Every card has a gold **Dawn** half and a violet **Dusk** half. Playing either half costs Light and tilts the Horizon. Push it far enough in one direction and the sky answers: **Daybreak** strikes for you, **Nightfall** weakens your foe. Then the Horizon resets to the middle and the duel goes on.

No install, no account, no build step needed to play. It works on desktop and mobile, and it can be installed as an offline app.

---

## What is in the Overkill Edition

- **Two-sided cards.** Each card is one card with two possible plays. Pick the half you want.
- **The Horizon.** Every play tilts it. At **+3**, Daybreak deals 7 damage and grants 5 Ward. At **−3**, Nightfall applies 2 Weak and draws 2 cards. Foe tilts count for you too.
- **A four-foe voyage.** The Mire, The Choir, The Glasswright and The Hollow King. Each has its own pattern, intent and tricks — Hush, Ward, Weak, forced tilts.
- **18 cards.** The 12 from the first version plus 6 new ones: Aurora, Prism, Meridian, Penumbra, Zenith and Umbra. Umbra purges itself after it resolves.
- **8 Boons.** Pick one at the start of every run: Sunstone, Moonwell, Twinflame, Horizon Walker, Emberheart, Lantern, Thornwake or Echo. Each changes how you build your deck.
- **Nightmare mode.** Unlocks after your first Voyage win. Foes have +25% HP and damage, and rest between duels heals less.
- **Daily Run.** A deterministic run seeded by the UTC date. Same day, same shuffle and rewards. Your best daily result is stored separately.
- **Save and continue.** Voyage runs save after each duel. Close the tab and pick up at the next foe.
- **Codex and achievements.** Cards, foes and boons are recorded as you meet them. Unlock achievements as you play.
- **Installable PWA with offline play.** A web manifest, generated icons and a service worker cache the whole game shell. A quiet "update ready" notice appears when a new version is waiting.
- **Adaptive atmosphere.** The sky tint, vignette and a quiet ambient layer shift with the Horizon. Reduced-motion preferences are respected.
- **Sound and keyboard controls.** A small Web Audio synth for hits, wards, omens and UI. Full keyboard play.

---

## How to play

1. **Begin the Duel** on the title screen and choose a Boon.
2. Each turn you draw 5 cards and gain 3 Light. The gem in a card's center band is its cost.
3. Click the **gold top half** to play Dawn, or the **violet bottom half** to play Dusk. Both halves use the same Light cost.
4. Every play moves the Horizon one step toward its side. Some cards swing it 2.
5. At **+3**, Daybreak triggers: 7 damage and 5 Ward. At **−3**, Nightfall triggers: 2 Weak and draw 2. The Horizon then resets to 0.
6. **Ward** blocks damage and fades at the start of your next turn. **Weak** cuts a foe's attack damage by 25% for its turns, up to 3 stacks. **Hush** silences the foe's next trick.
7. Win the duel, take one new card (or skip), heal, and face the next foe. Defeat all four to finish the run.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Play Dawn half | Click the gold top | `1`–`8` |
| Play Dusk half | Click the violet bottom | `Shift` + `1`–`8` |
| End turn | **End Turn** button | `E` |
| Begin from title | **Begin the Duel** | `Enter` |
| Close help / overlays | Close button | `Esc` |
| Toggle sound | Speaker button | — |

The title screen also has **Continue Run** when a Voyage save exists, **Nightmare** (locked until your first win), **Daily Run**, **Codex** and **How to Play**.

---

## Run it locally

You need Node.js 22 or newer for the build, server and tests. The game itself is plain HTML, CSS and JavaScript.

```bash
npm install          # installs Playwright (dev dependency only)
npm run build        # copies the public files into dist/ and writes dist/file-manifest.json
npm run serve        # serves dist/ at http://127.0.0.1:4173/
```

Open <http://127.0.0.1:4173/>. Use `PORT=8080 npm run serve` to change the port.

Other scripts:

```bash
npm test             # Playwright test suite against dist/ (run npm run build first)
npm run fonts        # re-download the four local woff2 fonts from Google Fonts (idempotent)
npm run icons        # regenerate the PWA icons in assets/icons/
```

`npm run fonts` skips files that already exist; pass `-- --force` to replace them. The fonts are committed, so you normally do not need to run it.

The game can also be served straight from the project root with any static file server, for example `python3 -m http.server 3000`. The service worker only registers on `https://`, `localhost` or `127.0.0.1`.

---

## Project structure

```text
index.html                 Page shell: title, battle, reward, end, help
styles.css                 Base tokens, fonts, buttons, title screen
styles-game.css            Top bar, enemy stage, intent, Horizon, player strip
styles-cards.css           Hand, card halves, reward cards, floating text
styles-overlays.css        Toasts, omen banner, reward/end/help overlays
styles-extra.css           Small polish and animations
styles-expansion.css       Glasswright and expansion card styling
styles-codex.css           Codex overlay and achievement styling
styles-atmosphere.css      Adaptive sky tint, vignette and omen flash
styles-meta.css            Boon picker and mode buttons

js/data.js                 Core cards, starter deck, reward pool, foes, constants
js/art.js                  Foe illustrations and icon paths
js/expansion.js            New cards, Glasswright, 8 boons, new icons
js/art-expansion.js        Glasswright illustration
js/fx.js                   Sky canvas, Web Audio synth, sound effects
js/engine.js               State, rendering, card markup, previews, floats
js/flow.js                 Run flow, combat rules, modes, save/continue, events
js/codex.js                Codex overlay, seen tracking, achievements
js/atmosphere.js           Adaptive visuals and quiet ambient layer
js/pwa.js                  Service worker registration and update toast

manifest.webmanifest       PWA manifest
sw.js                      Service worker (offline app shell)
assets/fonts/              Cinzel, Cormorant Garamond (regular + italic), Outfit
assets/icons/              Generated PWA icons (192, 512, maskable 512)

scripts/build.mjs          Clean dist/, copy allowlist, verify refs, write file manifest
scripts/serve.mjs          Tiny static server for dist/
scripts/fetch-fonts.mjs    Download the local woff2 fonts
scripts/make-icons.mjs     Generate the PWA icons with no dependencies

tests/                     Playwright test suite (run against dist/)
docs/OVERKILL_CONTRACT.md  Build contract used by the worker swarm
.github/workflows/ci.yml   Install, build and test on push / pull request
.github/workflows/sync-live.yml  Syncs the live build source into the repo
```

`dist/` is generated and ignored by git. `file-manifest.json` inside it lists every public file and is used by the live-sync workflow.

---

## Deployment

HALF-LIGHT is a static site. Deploy the contents of `dist/` to any static host (or the Freebuff Sites preview). There is no server-side code and no runtime network request: fonts, icons and scripts are all local.

The public preview is published at **https://half-light-afx83y-preview.freebuff.site/**.

To rebuild and redeploy:

```bash
npm run build
# deploy dist/ with your static host
```

The service worker caches the app shell on first load. When a new build changes `sw.js` or any precached file, bump `VERSION` in `sw.js` so returning players get the update notice.

---

## Testing

The test suite uses Playwright with headless Chromium and runs against `dist/` served by `scripts/serve.mjs`.

```bash
npm install
npx playwright install chromium
npm run build
npm test
```

CI runs the same steps on every push and pull request to `main`.

---

## Credits

- **Design, code and art:** built for this project. Foe illustrations and icons are inline SVG; the PWA icons are generated by `scripts/make-icons.mjs`.
- **Fonts:** Cinzel, Cormorant Garamond and Outfit, served locally from woff2 files fetched from Google Fonts. All three are licensed under the SIL Open Font License 1.1.
- **License:** MIT. See [LICENSE](LICENSE).

Built with a worker swarm: parallel agents owned separate parts of the Overkill Edition — core rules and flow, expansion content, Codex, atmosphere, PWA and operations, and QA — against a shared contract, then integrated and tested together.
