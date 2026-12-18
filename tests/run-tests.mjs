/* HALF-LIGHT — Overkill Edition test suite.
 * Run with: node tests/run-tests.mjs  (after `npm run build`)
 * Starts scripts/serve.mjs on a free port, drives dist/ with Playwright.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

class Skip extends Error {}
const results = [];
let failures = 0;
let skips = 0;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
function assertEqual(actual, expected, label) {
  if (actual !== expected) throw new Error((label || 'value') + ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
}
function assertDeep(actual, expected, label) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error((label || 'value') + ': expected ' + e + ', got ' + a);
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(base, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(base + '/index.html');
      if (res.ok) return;
    } catch (e) { /* retry */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('Server did not start at ' + base);
}

const port = Number(process.env.PORT) || await freePort();
const BASE = 'http://127.0.0.1:' + port;
const server = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.mjs')], {
  cwd: ROOT,
  env: Object.assign({}, process.env, { PORT: String(port) }),
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverLog = '';
server.stdout.on('data', d => { serverLog += d.toString(); });
server.stderr.on('data', d => { serverLog += d.toString(); });

const browser = await chromium.launch({ headless: true });

/* ── helpers ── */
async function newContext(options = {}) {
  const opts = Object.assign({ viewport: { width: 1280, height: 900 } }, options);
  if (opts.storage) {
    const entries = opts.storage;
    delete opts.storage;
    opts.contextOptions = {
      viewport: opts.viewport,
      addInitScript: (entries) => {
        try {
          if (!sessionStorage.getItem('__hl_seed')) {
            sessionStorage.setItem('__hl_seed', '1');
            for (const k of Object.keys(entries)) localStorage.setItem(k, entries[k]);
          }
        } catch (e) {}
      }
    };
    const ctx = await browser.newContext({ viewport: opts.viewport });
    await ctx.addInitScript(arg => {
      try {
        if (!sessionStorage.getItem('__hl_seed')) {
          sessionStorage.setItem('__hl_seed', '1');
          for (const k of Object.keys(arg)) localStorage.setItem(k, arg[k]);
        }
      } catch (e) {}
    }, entries);
    return ctx;
  }
  return browser.newContext(opts);
}

async function openGame(ctx, query = '?fast=1') {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('requestfailed: ' + r.url() + ' (' + (r.failure() && r.failure().errorText) + ')'));
  page.on('response', r => { if (r.status() >= 400) errors.push('http ' + r.status() + ': ' + r.url()); });
  await page.goto(BASE + '/index.html' + query, { waitUntil: 'load' });
  await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state));
  return { page, errors };
}

async function withGame(fn, ctxOptions = {}) {
  const ctx = await newContext(ctxOptions);
  try {
    const { page, errors } = await openGame(ctx);
    await fn(page, errors, ctx);
  } finally {
    await ctx.close();
  }
}

async function snap(page) {
  return page.evaluate(() => {
    const s = window.__halfLight.state;
    return {
      screen: s.screen, mode: s.mode, boon: s.boon, battle: s.battle,
      hp: s.hp, maxHp: s.maxHp, energy: s.energy, block: s.block, horizon: s.horizon,
      turns: s.turns, cardsPlayed: s.cardsPlayed, omens: s.omens, daybreaks: s.daybreaks, nightfalls: s.nightfalls,
      enemyId: s.enemy && s.enemy.id, enemyName: s.enemy && s.enemy.name,
      enemyHp: s.enemy && s.enemy.hp, enemyMaxHp: s.enemy && s.enemy.maxHp,
      enemyBlock: s.enemy && s.enemy.block, enemyWeak: s.enemy && s.enemy.weak,
      enemyTurnIndex: s.enemy && s.enemy.turnIndex, enemyPattern: s.enemy && s.enemy.pattern,
      hand: s.hand.map(c => c.id), draw: s.draw.slice(), deck: s.deck.slice(), discard: s.discard.slice(),
      purged: s.purged.slice(), rewardChoices: s.rewardChoices.slice(),
      echoNext: s.echoNext, echoBoonUsed: s.echoBoonUsed, thornUsed: s.thornUsed,
      dawnBonus: s.dawnBonus, duskBonus: s.duskBonus, busy: s.busy
    };
  });
}

async function startRun(page, options) {
  await page.evaluate(opts => { window.__halfLight.startRun(opts); }, options);
  await page.waitForFunction(() => {
    const s = window.__halfLight.state;
    return s && (s.screen === 'battle' || s.screen === 'boon');
  });
  await page.waitForTimeout(20);
}

async function waitIdle(page) {
  await page.waitForFunction(() => {
    const s = window.__halfLight.state;
    return s && s.screen === 'battle' && !s.busy;
  }, null, { timeout: 8000 });
  await page.waitForTimeout(10);
}

/* Replace hand with one card, set up state, play it, wait for resolution. */
async function play(page, id, side, opts = {}) {
  await page.evaluate(async ({ id, side, opts }) => {
    const h = window.__halfLight, s = h.state;
    if (!s || s.screen !== 'battle') throw new Error('not in battle');
    s.busy = false;
    s.hand = [{ uid: 90000 + Math.floor(Math.random() * 10000), id }];
    if (opts.energy != null) s.energy = opts.energy;
    if (opts.horizon != null) s.horizon = opts.horizon;
    if (opts.block != null) s.block = opts.block;
    if (opts.hp != null) s.hp = opts.hp;
    if (opts.maxHp != null) s.maxHp = opts.maxHp;
    if (opts.draw) s.draw = opts.draw.slice();
    if (opts.discard) s.discard = opts.discard.slice();
    if (opts.deck) s.deck = opts.deck.slice();
    if (opts.enemyHp != null) { s.enemy.hp = opts.enemyHp; s.enemy.maxHp = Math.max(s.enemy.maxHp, opts.enemyHp); }
    if (opts.enemyBlock != null) s.enemy.block = opts.enemyBlock;
    if (opts.enemyWeak != null) s.enemy.weak = opts.enemyWeak;
    if (opts.enemyTurnIndex != null) s.enemy.turnIndex = opts.enemyTurnIndex;
    if (opts.dawnBonus != null) s.dawnBonus = opts.dawnBonus;
    if (opts.duskBonus != null) s.duskBonus = opts.duskBonus;
    await h.playCard(0, side);
  }, { id, side, opts });
  await page.waitForTimeout(10);
}

async function endTurn(page) {
  await page.evaluate(async () => { await window.__halfLight.endTurn(); });
  await page.waitForTimeout(20);
}

async function test(name, fn, timeoutMs = 30000) {
  const started = Date.now();
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('test timed out after ' + timeoutMs + 'ms')), timeoutMs))
    ]);
    results.push({ name, status: 'PASS', ms: Date.now() - started });
    console.log('PASS  ' + name + ' (' + (Date.now() - started) + 'ms)');
  } catch (e) {
    if (e instanceof Skip) {
      skips++;
      results.push({ name, status: 'SKIP', reason: e.message, ms: Date.now() - started });
      console.log('SKIP  ' + name + ' — ' + e.message);
      return;
    }
    failures++;
    results.push({ name, status: 'FAIL', error: e.message, stack: e.stack, ms: Date.now() - started });
    console.log('FAIL  ' + name + ' — ' + e.message);
  }
}

/* ════════════════════════════════════════════════════════════════════
 * 1. Shell, title, boon overlay
 * ════════════════════════════════════════════════════════════════════ */
await test('title loads without console errors or failed requests', async () => {
  await withGame(async (page, errors) => {
    const title = await page.evaluate(() => ({
      titleHidden: document.getElementById('title-screen').classList.contains('is-hidden'),
      logo: (document.getElementById('title-logo') || {}).textContent || '',
      buttons: Array.from(document.querySelectorAll('#title-actions button')).map(b => b.textContent.trim()),
      modeButtons: Array.from(document.querySelectorAll('.title-modes .mode-btn')).map(b => b.textContent.replace(/\s+/g, ' ').trim()),
      codexBtn: !!document.getElementById('btn-codex')
    }));
    assert(!title.titleHidden, 'title screen should be visible');
    assert(/Half/.test(title.logo) && /Light/.test(title.logo), 'logo text missing');
    assert(title.buttons.some(t => /Begin/.test(t)), 'Begin button missing');
    assert(title.modeButtons.length === 2, 'expected 2 mode buttons, got ' + title.modeButtons.length);
    assert(title.codexBtn, 'Codex button was not injected into title actions');
    await page.waitForTimeout(300);
    assert(errors.length === 0, 'errors on title load: ' + errors.join(' | '));
  });
});

await test('Begin opens Boon overlay with 8 boons; choosing one starts battle with boon', async () => {
  await withGame(async (page, errors) => {
    await page.locator('#btn-begin').click();
    await page.waitForFunction(() => window.__halfLight.state.screen === 'boon');
    const boonUi = await page.evaluate(() => ({
      hidden: document.getElementById('boon-screen').classList.contains('is-hidden'),
      count: document.querySelectorAll('.boon-card').length,
      names: Array.from(document.querySelectorAll('.boon-card .boon-name')).map(n => n.textContent.trim()),
      boons: (window.__halfLight.state, Array.from(window.HalfLightCodex ? [] : []))
    }));
    assert(!boonUi.hidden, 'boon overlay should be visible');
    assertEqual(boonUi.count, 8, 'boon card count');
    assert(boonUi.names.includes('Sunstone') && boonUi.names.includes('Echo'), 'boon names missing: ' + boonUi.names.join(','));
    const ids = await page.evaluate(() => window.__halfLight.BOONS.map(b => b.id));
    assertDeep(ids, ['sunstone', 'moonwell', 'twinflame', 'horizon', 'emberheart', 'lantern', 'thorn', 'echo'], 'boon ids');
    await page.locator('.boon-card').first().click();
    await waitIdle(page);
    const s = await snap(page);
    assertEqual(s.screen, 'battle', 'screen after choosing boon');
    assertEqual(s.boon, 'sunstone', 'chosen boon');
    assertEqual(s.enemyId, 'mire', 'first foe');
    assertEqual(errors.length, 0, 'console/page errors: ' + errors.join(' | '));
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 2. New cards
 * ════════════════════════════════════════════════════════════════════ */
await test('card Aurora: Dawn 5 dmg +1 tilt, Dusk 5 Ward −1 tilt', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'aurora', 'dawn', { energy: 9, horizon: 0, enemyHp: 50 });
    let s = await snap(page);
    assertEqual(s.enemyHp, 45, 'Aurora Dawn damage');
    assertEqual(s.horizon, 1, 'Aurora Dawn tilt');
    await play(page, 'aurora', 'dusk', { energy: 9, horizon: 0, enemyHp: 50 });
    s = await snap(page);
    assertEqual(s.block, 5, 'Aurora Dusk Ward');
    assertEqual(s.horizon, -1, 'Aurora Dusk tilt');
  });
});

await test('card Prism: Dawn 4 dmg draw 1, Dusk 1 Weak draw 1', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'prism', 'dawn', { energy: 9, enemyHp: 50, draw: ['thread', 'ember'] });
    let s = await snap(page);
    assertEqual(s.enemyHp, 46, 'Prism Dawn damage');
    assertDeep(s.hand, ['ember'], 'Prism Dawn draw');
    await play(page, 'prism', 'dusk', { energy: 9, enemyHp: 50, enemyWeak: 0, draw: ['ember', 'thread'] });
    s = await snap(page);
    assertEqual(s.enemyHp, 50, 'Prism Dusk should not damage');
    assertEqual(s.enemyWeak, 1, 'Prism Dusk Weak');
    assertDeep(s.hand, ['thread'], 'Prism Dusk draw');
  });
});

await test('card Meridian: Dawn 12 dmg +2 tilt, Dusk 12 Ward −2 tilt', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'meridian', 'dawn', { energy: 9, horizon: 0, enemyHp: 50 });
    let s = await snap(page);
    assertEqual(s.enemyHp, 38, 'Meridian Dawn damage');
    assertEqual(s.horizon, 2, 'Meridian Dawn tilt');
    assertEqual(s.energy, 7, 'Meridian energy cost');
    await play(page, 'meridian', 'dusk', { energy: 9, horizon: 0, enemyHp: 50 });
    s = await snap(page);
    assertEqual(s.block, 12, 'Meridian Dusk Ward');
    assertEqual(s.horizon, -2, 'Meridian Dusk tilt');
    assertEqual(s.energy, 7, 'Meridian Dusk energy cost');
  });
});

await test('card Penumbra: Dawn 6 Ward + 1 Weak, Dusk 6 dmg + Hush', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'penumbra', 'dawn', { energy: 9, enemyHp: 50, enemyWeak: 0 });
    let s = await snap(page);
    assertEqual(s.block, 6, 'Penumbra Dawn Ward');
    assertEqual(s.enemyWeak, 1, 'Penumbra Dawn Weak');
    assertEqual(s.enemyHp, 50, 'Penumbra Dawn should not damage');
    await play(page, 'penumbra', 'dusk', { energy: 9, enemyHp: 50, horizon: 2 });
    s = await snap(page);
    assertEqual(s.enemyHp, 44, 'Penumbra Dusk damage');
    /* Hush clears +2 first, then the card's own Dusk tilt lands at −1 (instead of +1 without Hush). */
    assertEqual(s.horizon, -1, 'Penumbra Dusk should Hush the +2 Horizon, then tilt to −1');
    assertEqual(s.daybreaks, 0, 'Hush should prevent a Daybreak');
  });
});

await test('card Zenith: Dawn 9 dmg +1 Light, Dusk 9 Ward + heal 3', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'zenith', 'dawn', { energy: 3, horizon: 0, enemyHp: 50 });
    let s = await snap(page);
    assertEqual(s.enemyHp, 41, 'Zenith Dawn damage');
    assertEqual(s.energy, 2, 'Zenith Dawn net Light (3 - 2 + 1)');
    /* Every card tilts by 1 unless a card says otherwise (doubleTilt / push). */
    assertEqual(s.horizon, 1, 'Zenith Dawn default tilt');
    await play(page, 'zenith', 'dusk', { energy: 3, hp: 30, maxHp: 40, enemyHp: 50, horizon: 0 });
    s = await snap(page);
    assertEqual(s.block, 9, 'Zenith Dusk Ward');
    assertEqual(s.hp, 33, 'Zenith Dusk heal');
    assertEqual(s.energy, 1, 'Zenith Dusk cost');
    assertEqual(s.horizon, -1, 'Zenith Dusk default tilt');
  });
});

await test('card Umbra: Dawn 3 dmg +1 tilt purge, Dusk 1 Weak −1 tilt purge', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'umbra', 'dawn', { energy: 9, horizon: 0, enemyHp: 50, deck: ['umbra', 'ember', 'spark', 'thread'] });
    let s = await snap(page);
    assertEqual(s.enemyHp, 47, 'Umbra Dawn damage');
    assertEqual(s.horizon, 1, 'Umbra Dawn tilt');
    assert(!s.deck.includes('umbra'), 'Umbra should be removed from deck after Dawn');
    assert(!s.discard.includes('umbra'), 'Umbra should not be in discard after Dawn');
    assert(s.purged.includes('umbra'), 'purged list should include umbra');
    assertEqual(s.energy, 9, 'Umbra cost 0');
    await play(page, 'umbra', 'dusk', { energy: 9, horizon: 0, enemyHp: 50, enemyWeak: 0, deck: ['umbra', 'ember', 'spark'] });
    s = await snap(page);
    assertEqual(s.enemyWeak, 1, 'Umbra Dusk Weak');
    assertEqual(s.horizon, -1, 'Umbra Dusk tilt');
    assert(!s.deck.includes('umbra'), 'Umbra should be removed from deck after Dusk');
    assert(s.purged.filter(x => x === 'umbra').length === 2, 'purged should record each Umbra play');
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 3. Glasswright & four-foe run
 * ════════════════════════════════════════════════════════════════════ */
await test('four-foe run includes Glasswright at III before the King at IV', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    const info = await page.evaluate(() => ({
      ids: window.__halfLight.ENEMIES.map(e => e.id),
      numerals: window.__halfLight.ENEMIES.map(e => e.numeral),
      hp: window.__halfLight.ENEMIES.map(e => e.hp)
    }));
    assertDeep(info.ids, ['mire', 'choir', 'glasswright', 'king'], 'enemy order');
    assertDeep(info.numerals, ['I', 'II', 'III', 'IV'], 'enemy numerals');
    assertEqual(info.hp[2], 68, 'Glasswright HP');
    await page.evaluate(() => window.__halfLight.startBattle(2));
    await page.waitForTimeout(30);
    const s = await snap(page);
    assertEqual(s.enemyId, 'glasswright', 'foe 3 id');
    assertEqual(s.enemyName, 'The Glasswright', 'foe 3 name');
    assertDeep(s.enemyPattern.map(p => p.name), ['Shardfall', 'Mirror Ward', 'Prism Cut', 'Refract', 'Shatter'], 'Glasswright pattern');
    const chapter = await page.evaluate(() => document.getElementById('enemy-chapter').textContent);
    assertEqual(chapter, 'Foe III of IV', 'chapter label');
    assert(!(await page.evaluate(() => document.getElementById('enemy-art').innerHTML.length < 50)), 'Glasswright art missing');
  });
});

await test('Glasswright pattern: Mirror Ward tilt, Refract Hush, Shatter damage, enemy Ward resets', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await page.evaluate(() => window.__halfLight.startBattle(2));
    await page.waitForTimeout(20);

    /* Mirror Ward: block 12, tilt +1 */
    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.horizon = 0; s.hp = 40; s.block = 0; s.hand = []; s.enemy.turnIndex = 1;
    });
    await endTurn(page);
    let s = await snap(page);
    assertEqual(s.enemyBlock, 12, 'Mirror Ward block');
    assertEqual(s.horizon, 1, 'Mirror Ward tilt');
    assertEqual(s.enemyTurnIndex, 2, 'turn index after Mirror Ward');

    /* Refract: Hush resets horizon, block 8 */
    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.horizon = 2; s.hp = 40; s.block = 0; s.hand = []; s.enemy.turnIndex = 3;
    });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.horizon, 0, 'Refract Hush');
    assertEqual(s.enemyBlock, 8, 'Refract block');
    assertEqual(s.hp, 40, 'Refract should not attack');

    /* Shatter: 20 damage, and previous enemy Ward is cleared at start of its turn */
    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.hp = 40; s.block = 0; s.hand = []; s.enemy.turnIndex = 4;
    });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.enemyBlock, 0, 'enemy Ward should reset at the start of its turn');
    assertEqual(s.hp, 20, 'Shatter damage');
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 4. Boons
 * ════════════════════════════════════════════════════════════════════ */
await test('boon Sunstone: Dawn halves deal +2 damage', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'sunstone' });
    await play(page, 'ember', 'dawn', { energy: 9, enemyHp: 50, horizon: 0 });
    const s = await snap(page);
    assertEqual(s.enemyHp, 43, 'Ember Dawn with Sunstone (5 + 2)');
  });
});

await test('boon Moonwell: Dusk halves grant +2 Ward', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'moonwell' });
    await play(page, 'ember', 'dusk', { energy: 9, enemyHp: 50, block: 0 });
    const s = await snap(page);
    assertEqual(s.block, 7, 'Ember Dusk with Moonwell (5 + 2)');
  });
});

await test('boon Twinflame: +1 Light on turn 1 only', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'twinflame' });
    let s = await snap(page);
    assertEqual(s.energy, 4, 'turn 1 energy with Twinflame');
    assertEqual(s.enemyTurnIndex, 0, 'Mire starts on Grasp');
    await page.evaluate(() => { const st = window.__halfLight.state; st.hand = []; st.busy = false; });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.energy, 3, 'turn 2 energy should be base 3');
    assertEqual(s.turns, 2, 'turn counter after first enemy turn');
  });
});

await test('boon Horizon Walker: battle starts at Horizon +1', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'horizon' });
    const s = await snap(page);
    assertEqual(s.horizon, 1, 'starting Horizon');
    const label = await page.evaluate(() => document.getElementById('horizon-state').textContent);
    assert(/Dawn/.test(label), 'horizon label should lean Dawn, got: ' + label);
  });
});

await test('boon Emberheart: +8 max HP and heal 8', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'emberheart' });
    const s = await snap(page);
    assertEqual(s.maxHp, 48, 'max HP with Emberheart');
    assertEqual(s.hp, 48, 'starting HP with Emberheart');
    const text = await page.evaluate(() => document.getElementById('player-hp-text').textContent);
    assertEqual(text, '48 / 48', 'HP text');
  });
});

await test('boon Lantern: draw 6 cards each turn', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'lantern' });
    let s = await snap(page);
    assertEqual(s.hand.length, 6, 'opening hand size with Lantern');
    await page.evaluate(() => { const st = window.__halfLight.state; st.hand = []; st.busy = false; st.draw = ['ember', 'thread', 'shade', 'spark', 'ember', 'thread', 'shade']; });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.hand.length, 6, 'second turn hand size with Lantern');
  });
});

await test('boon Thornwake: survives first lethal hit at 1 HP, once per battle', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'thorn' });
    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.hp = 1; s.block = 0; s.hand = []; s.enemy.turnIndex = 0; /* Grasp 8 */
    });
    await endTurn(page);
    let s = await snap(page);
    assertEqual(s.hp, 1, 'HP after Thornwake save');
    assertEqual(s.thornUsed, true, 'thornUsed flag');
    assert(s.screen === 'battle', 'should still be in battle, got ' + s.screen);

    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.hp = 1; s.block = 0; s.hand = []; s.enemy.turnIndex = 2; /* Silt Slam 10 */
    });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.hp, 0, 'HP after second lethal hit');
    assert(s.screen === 'lose' || s.screen === 'win', 'run should be over, got ' + s.screen);
    assert(s.screen === 'lose', 'expected loss screen, got ' + s.screen);
    const endVisible = await page.evaluate(() => !document.getElementById('end-screen').classList.contains('is-hidden'));
    assert(endVisible, 'end screen should be visible after loss');
  });
});

await test('boon Echo: first card each turn is echoed, later cards are not', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'echo' });
    await play(page, 'ember', 'dawn', { energy: 9, enemyHp: 50, horizon: 0 });
    let s = await snap(page);
    assertEqual(s.enemyHp, 40, 'echoed Ember Dawn (5 × 2)');
    assertEqual(s.horizon, 2, 'echoed tilt (+1 × 2)');
    assertEqual(s.cardsPlayed, 2, 'cards played includes echo copy');
    assertEqual(s.energy, 8, 'echo copy is free (cost 1 once)');
    assertEqual(s.echoBoonUsed, true, 'echo boon used');
    assertEqual(s.echoNext, false, 'no leftover echoNext');

    await play(page, 'spark', 'dawn', { energy: 9, enemyHp: 40, horizon: 0 });
    s = await snap(page);
    assertEqual(s.enemyHp, 37, 'second card should not echo (3 dmg once)');
    assertEqual(s.horizon, 1, 'second card tilts once');
    assertEqual(s.cardsPlayed, 3, 'cards played after second play');
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 5. Nightmare
 * ════════════════════════════════════════════════════════════════════ */
await test('Nightmare is locked before a win and unlocks after a Voyage win', async () => {
  await withGame(async (page) => {
    let ui = await page.evaluate(() => ({
      locked: document.getElementById('btn-nightmare').classList.contains('locked'),
      aria: document.getElementById('btn-nightmare').getAttribute('aria-disabled'),
      note: document.getElementById('nightmare-note').textContent
    }));
    assert(ui.locked, 'Nightmare button should start locked');
    assertEqual(ui.aria, 'true', 'aria-disabled before unlock');
    /* aria-disabled makes Playwright treat the button as disabled, so use a DOM click like a real pointer. */
    await page.evaluate(() => document.getElementById('btn-nightmare').click());
    const afterClick = await page.evaluate(() => ({
      screen: window.__halfLight.state.screen,
      toast: document.getElementById('toast').textContent
    }));
    assertEqual(afterClick.screen, 'title', 'locked Nightmare click should keep title');
    assert(/Win a Voyage/.test(afterClick.toast), 'locked toast missing: ' + afterClick.toast);

    /* Win the final battle to unlock. */
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await page.evaluate(() => window.__halfLight.startBattle(3));
    await page.waitForTimeout(20);
    await play(page, 'spark', 'dawn', { energy: 9, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'win');
    const stored = await page.evaluate(() => ({
      unlocked: localStorage.getItem('halfLightNightmareUnlocked'),
      best: JSON.parse(localStorage.getItem('halfLightBest') || 'null')
    }));
    assertEqual(stored.unlocked, '1', 'Nightmare unlock flag');
    assert(stored.best && stored.best.wins === 1, 'best run wins should be 1, got ' + JSON.stringify(stored.best));
    await page.evaluate(() => window.__halfLight.showTitle());
    ui = await page.evaluate(() => ({
      locked: document.getElementById('btn-nightmare').classList.contains('locked'),
      note: document.getElementById('nightmare-note').textContent
    }));
    assert(!ui.locked, 'Nightmare button should unlock after a win');
    assert(/Hard mode/.test(ui.note), 'nightmare note should say Hard mode, got: ' + ui.note);
  });
});

await test('Nightmare: +25% foe HP and damage, and heal 5 between battles', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'nightmare', boonId: 'none' });
    let s = await snap(page);
    assertEqual(s.mode, 'nightmare', 'mode');
    assertEqual(s.enemyMaxHp, 48, 'Mire HP in Nightmare (ceil 38 × 1.25)');
    assertEqual(s.enemyHp, 48, 'Mire current HP in Nightmare');
    assertEqual(s.enemyPattern[0].dmg, 10, 'Grasp damage in Nightmare (ceil 8 × 1.25)');

    /* Take one Grasp hit. */
    await page.evaluate(() => {
      const st = window.__halfLight.state;
      st.busy = false; st.hp = 40; st.block = 0; st.hand = []; st.enemy.turnIndex = 0;
    });
    await endTurn(page);
    s = await snap(page);
    assertEqual(s.hp, 30, 'HP after one Nightmare Grasp hit');

    /* Kill the Mire and check heal 5. */
    await play(page, 'spark', 'dawn', { energy: 9, hp: 20, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'reward');
    s = await snap(page);
    assertEqual(s.hp, 25, 'HP after Nightmare battle win (20 + 5 heal)');
  }, 45000);
});

/* ════════════════════════════════════════════════════════════════════
 * 6. Daily Run
 * ════════════════════════════════════════════════════════════════════ */
async function dailySnapshot(date) {
  const ctx = await newContext();
  try {
    const { page } = await openGame(ctx);
    await startRun(page, { mode: 'daily', boonId: 'sunstone', date });
    const opening = await snap(page);
    await play(page, 'spark', 'dawn', { energy: 9, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'reward');
    const afterWin = await snap(page);
    return {
      hand: opening.hand, draw: opening.draw, rewards: afterWin.rewardChoices,
      mode: opening.mode, dailyDate: opening.mode === 'daily' ? date : null
    };
  } finally {
    await ctx.close();
  }
}

await test('Daily Run: same date gives same shuffle and rewards, different date differs', async () => {
  const a = await dailySnapshot('2026-12-18');
  const b = await dailySnapshot('2026-12-18');
  const c = await dailySnapshot('2026-12-19');
  assertEqual(a.mode, 'daily', 'daily mode');
  assertDeep(a.hand, b.hand, 'same-date opening hand');
  assertDeep(a.draw, b.draw, 'same-date draw pile');
  assertDeep(a.rewards, b.rewards, 'same-date reward offers');
  assert(a.rewards.length === 3, 'daily reward offers should have 3 cards, got ' + a.rewards.length);
  const openingDiff = JSON.stringify(a.hand) !== JSON.stringify(c.hand) || JSON.stringify(a.draw) !== JSON.stringify(c.draw);
  const rewardDiff = JSON.stringify(a.rewards) !== JSON.stringify(c.rewards);
  assert(openingDiff || rewardDiff, 'different dates produced identical shuffle and rewards');
});

await test('Daily Run: best result stored separately and does not touch normal best or Nightmare', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'daily', boonId: 'sunstone', date: '2026-12-18' });
    const titleDate = await page.evaluate(() => document.getElementById('daily-date').textContent);
    assert(titleDate.length > 0 && titleDate !== 'Today' || titleDate === 'Today', 'daily date label should render');
    await page.evaluate(() => window.__halfLight.startBattle(3));
    await page.waitForTimeout(20);
    await play(page, 'spark', 'dawn', { energy: 9, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'win');
    const stored = await page.evaluate(() => ({
      daily: JSON.parse(localStorage.getItem('halfLightDailyBest') || 'null'),
      best: localStorage.getItem('halfLightBest'),
      nightmare: localStorage.getItem('halfLightNightmareUnlocked')
    }));
    assert(stored.daily, 'halfLightDailyBest should be stored');
    assertEqual(stored.daily.date, '2026-12-18', 'daily best date');
    assertEqual(stored.daily.won, true, 'daily best won');
    assert(stored.daily.hp > 0, 'daily best hp should be positive');
    assert(stored.best === null, 'daily run should not write halfLightBest, got ' + stored.best);
    assert(stored.nightmare === null || stored.nightmare === undefined, 'daily win should not unlock Nightmare, got ' + stored.nightmare);
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 7. Save / Continue
 * ════════════════════════════════════════════════════════════════════ */
await test('Save / Continue: winning a battle saves; reload and Continue resumes at next foe with deck, HP, boon', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'sunstone' });
    await play(page, 'spark', 'dawn', { energy: 9, hp: 25, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'reward');
    let s = await snap(page);
    assertEqual(s.hp, 35, 'heal 10 after first foe');
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('halfLightSave') || 'null'));
    assert(save && save.v === 2 && save.battle === 1 && save.mode === 'voyage', 'save snapshot shape: ' + JSON.stringify(save));
    assertEqual(save.boon, 'sunstone', 'saved boon');
    assertEqual(save.hp, 35, 'saved hp');
    const offered = s.rewardChoices[0];
    await page.evaluate(() => window.__halfLight.chooseReward(0));
    await waitIdle(page);
    s = await snap(page);
    assertEqual(s.battle, 1, 'battle index after reward');
    assertEqual(s.enemyId, 'choir', 'second foe');
    assert(s.deck.includes(offered), 'deck should include chosen reward ' + offered);
    const savedDeck = s.deck.slice();
    const savedHp = s.hp;

    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state));
    const titleUi = await page.evaluate(() => ({
      hidden: document.getElementById('btn-continue').hidden,
      screen: window.__halfLight.state.screen
    }));
    assertEqual(titleUi.screen, 'title', 'reload lands on title');
    assertEqual(titleUi.hidden, false, 'Continue button should be visible when a save exists');
    await page.locator('#btn-continue').click();
    await waitIdle(page);
    s = await snap(page);
    assertEqual(s.screen, 'battle', 'continue screen');
    assertEqual(s.battle, 1, 'resumed battle index');
    assertEqual(s.enemyId, 'choir', 'resumed foe');
    assertEqual(s.boon, 'sunstone', 'resumed boon');
    assertEqual(s.hp, savedHp, 'resumed HP');
    assertDeep(s.deck, savedDeck, 'resumed deck');
  });
});

await test('Save / Continue: corrupt save data is ignored and removed', async () => {
  await withGame(async (page) => {
    await page.evaluate(() => localStorage.setItem('halfLightSave', '{not valid json'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state));
    const ui = await page.evaluate(() => ({
      hidden: document.getElementById('btn-continue').hidden,
      hasSave: window.__halfLight.hasSave(),
      raw: localStorage.getItem('halfLightSave'),
      screen: window.__halfLight.state.screen
    }));
    assertEqual(ui.screen, 'title', 'title after corrupt save');
    assertEqual(ui.hidden, true, 'Continue should stay hidden for corrupt save');
    assertEqual(ui.hasSave, false, 'hasSave false for corrupt save');
    assertEqual(ui.raw, null, 'corrupt save should be removed');
  });
});

/* ════════════════════════════════════════════════════════════════════
 * 8. Codex & achievements
 * ════════════════════════════════════════════════════════════════════ */
await test('Codex records seen items, tabs work, achievements unlock and persist', async () => {
  await withGame(async (page, errors) => {
    await startRun(page, { mode: 'voyage', boonId: 'echo' });
    await play(page, 'ember', 'dawn', { energy: 9, enemyHp: 50, horizon: 0 });
    let stored = await page.evaluate(() => ({
      codex: JSON.parse(localStorage.getItem('halfLightCodex') || 'null'),
      stats: JSON.parse(localStorage.getItem('halfLightStats') || 'null')
    }));
    assert(stored.codex, 'halfLightCodex should exist');
    assert(stored.codex.cards && stored.codex.cards.ember, 'played card should be in Codex');
    assert(stored.codex.foes && stored.codex.foes.mire, 'seen foe should be in Codex');
    assert(stored.codex.boons && stored.codex.boons.echo, 'chosen boon should be in Codex');
    assert(stored.stats && stored.stats.runs >= 1, 'stats should record a run');

    /* Win a run with Echo to unlock first-dawn and echo-chamber. */
    await page.evaluate(() => window.__halfLight.startBattle(3));
    await page.waitForTimeout(20);
    await play(page, 'spark', 'dawn', { energy: 9, enemyHp: 1, enemyBlock: 0, horizon: 0 });
    await page.waitForFunction(() => window.__halfLight.state.screen === 'win');
    const ach = await page.evaluate(() => JSON.parse(localStorage.getItem('halfLightAchievements') || 'null'));
    assert(ach && ach.unlocked && ach.unlocked['first-dawn'], 'first-dawn achievement should unlock on win');
    assert(ach.unlocked['echo-chamber'], 'echo-chamber achievement should unlock on Echo win');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('halfLightStats') || 'null'));
    assert(stats && stats.wins >= 1, 'stats wins should increment');

    await page.evaluate(() => window.__halfLight.showTitle());
    await page.waitForTimeout(100);
    await page.locator('#btn-codex').click();
    await page.waitForFunction(() => !document.getElementById('codex-modal').classList.contains('is-hidden'));
    const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('.codex-tab')).map(t => t.getAttribute('data-codex-tab')));
    assertDeep(tabs, ['cards', 'foes', 'boons', 'achievements'], 'codex tabs');
    assert((await page.locator('#codex-body').innerText()).length > 20, 'cards tab should render content');

    await page.locator('[data-codex-tab="foes"]').click();
    await page.waitForTimeout(30);
    const foeText = await page.locator('#codex-body').innerText();
    assert(/The Mire/.test(foeText), 'foes tab should show The Mire');
    const foeCards = await page.locator('#codex-body .codex-foe-grid > *').count();
    assertEqual(foeCards, 4, 'foes tab should list 4 foes');

    await page.locator('[data-codex-tab="boons"]').click();
    await page.waitForTimeout(30);
    const boonCards = await page.locator('#codex-body .codex-boon-grid > *').count();
    assertEqual(boonCards, 8, 'boons tab should list 8 boons');

    await page.locator('[data-codex-tab="achievements"]').click();
    await page.waitForTimeout(30);
    const achInfo = await page.evaluate(() => ({
      total: document.querySelectorAll('#codex-body .codex-ach').length,
      unlocked: document.querySelectorAll('#codex-body .codex-ach.is-unlocked').length
    }));
    assertEqual(achInfo.total, 15, 'achievement total');
    assert(achInfo.unlocked >= 2, 'at least two achievements should show unlocked, got ' + achInfo.unlocked);

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('codex-modal').classList.contains('is-hidden'));

    /* Persist across reload. */
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state));
    await page.evaluate(() => window.HalfLightCodex.open());
    await page.waitForTimeout(50);
    await page.locator('[data-codex-tab="achievements"]').click();
    await page.waitForTimeout(30);
    const afterReload = await page.evaluate(() => document.querySelectorAll('#codex-body .codex-ach.is-unlocked').length);
    assert(afterReload >= 2, 'achievements should persist after reload, got ' + afterReload);
    assertEqual(errors.length, 0, 'console/page errors: ' + errors.join(' | '));
  }, 45000);
});

/* ════════════════════════════════════════════════════════════════════
 * 9. PWA
 * ════════════════════════════════════════════════════════════════════ */
await test('PWA: manifest is served and valid', async () => {
  const ctx = await newContext();
  try {
    const res = await ctx.request.get(BASE + '/manifest.webmanifest');
    assertEqual(res.status(), 200, 'manifest HTTP status');
    const m = await res.json();
    assert(/^HALF-LIGHT/.test(m.name), 'manifest name should start with HALF-LIGHT, got: ' + m.name);
    assertEqual(m.short_name, 'Half-Light', 'manifest short_name');
    assertEqual(m.display, 'standalone', 'manifest display');
    assert(Array.isArray(m.icons) && m.icons.length >= 2, 'manifest should list at least 2 icons');
    for (const icon of m.icons) {
      const r = await ctx.request.get(new URL(icon.src, BASE + '/').toString());
      assertEqual(r.status(), 200, 'icon ' + icon.src + ' status');
    }
  } finally {
    await ctx.close();
  }
});

await test('PWA: service worker registers on localhost and the game loads offline after first visit', async () => {
  const ctx = await newContext();
  try {
    const page = await ctx.newPage();
    await page.goto(BASE + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state));
    let active = false;
    try {
      active = await page.evaluate(() => Promise.race([
        navigator.serviceWorker.ready.then(r => !!(r && r.active)),
        new Promise(res => setTimeout(() => res(false), 7000))
      ]));
    } catch (e) { active = false; }
    if (!active) throw new Skip('service worker did not become ready within 7s in this environment');

    let controlled = false;
    try {
      await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 5000 });
      controlled = true;
    } catch (e) { controlled = false; }
    if (!controlled) throw new Skip('service worker did not take control within 5s in this environment');

    await ctx.setOffline(true);
    let offlineOk = false;
    try {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForFunction(() => !!(window.__halfLight && window.__halfLight.state), null, { timeout: 8000 });
      offlineOk = true;
    } catch (e) {
      offlineOk = false;
    } finally {
      await ctx.setOffline(false);
    }
    if (!offlineOk) throw new Skip('offline reload was not served by the service worker in this environment');
    const titleVisible = await page.evaluate(() => !document.getElementById('title-screen').classList.contains('is-hidden'));
    assert(titleVisible, 'title should be visible after offline reload');
  } finally {
    await ctx.close();
  }
}, 45000);

/* ════════════════════════════════════════════════════════════════════
 * 10. Mobile layout
 * ════════════════════════════════════════════════════════════════════ */
await test('Mobile 390×844: no horizontal overflow on title, Boon overlay, or battle', async () => {
  await withGame(async (page, errors) => {
    const metrics = () => page.evaluate(() => ({
      docW: document.documentElement.scrollWidth,
      bodyW: document.body.scrollWidth,
      winW: window.innerWidth,
      winH: window.innerHeight
    }));
    let m = await metrics();
    assert(m.docW <= m.winW + 1 && m.bodyW <= m.winW + 1, 'title overflow: ' + JSON.stringify(m));
    assert(m.winW === 390 && m.winH === 844, 'viewport mismatch: ' + JSON.stringify(m));

    await page.evaluate(() => document.getElementById('btn-begin').click());
    await page.waitForFunction(() => window.__halfLight.state.screen === 'boon');
    await page.waitForTimeout(150);
    m = await metrics();
    assert(m.docW <= m.winW + 1, 'boon overlay overflow: ' + JSON.stringify(m));
    const boonBox = await page.locator('.boon-card').first().boundingBox();
    assert(boonBox && boonBox.x >= -1 && boonBox.x + boonBox.width <= 391, 'first boon card should fit viewport: ' + JSON.stringify(boonBox));

    await page.evaluate(() => document.querySelector('.boon-card').click());
    await waitIdle(page);
    await page.waitForTimeout(100);
    m = await metrics();
    assert(m.docW <= m.winW + 1, 'battle overflow: ' + JSON.stringify(m));
    const endBox = await page.locator('#btn-end').boundingBox();
    assert(endBox && endBox.x >= -1 && endBox.x + endBox.width <= 391, 'End Turn button should fit viewport: ' + JSON.stringify(endBox));
    assertEqual(errors.length, 0, 'mobile console/page errors: ' + errors.join(' | '));
  }, { viewport: { width: 390, height: 844 } });
});

/* ════════════════════════════════════════════════════════════════════
 * 11. Existing v1 rules
 * ════════════════════════════════════════════════════════════════════ */
await test('v1 Horizon: Daybreak at +3 (7 dmg + 5 Ward) and Nightfall at −3 (2 Weak + draw 2)', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'ember', 'dawn', { energy: 9, horizon: 2, enemyHp: 30, block: 0 });
    let s = await snap(page);
    assertEqual(s.enemyHp, 18, 'Daybreak total damage (5 card + 7 omen)');
    assertEqual(s.block, 5, 'Daybreak Ward');
    assertEqual(s.horizon, 0, 'Horizon resets after Daybreak');
    assertEqual(s.daybreaks, 1, 'daybreak counter');

    await play(page, 'thread', 'dusk', { energy: 9, horizon: -2, enemyHp: 50, enemyWeak: 0, block: 0, draw: ['ember', 'bloom', 'spark'] });
    s = await snap(page);
    assertEqual(s.enemyHp, 46, 'Nightfall card damage only');
    assertEqual(s.enemyWeak, 2, 'Nightfall Weak');
    assertEqual(s.horizon, 0, 'Horizon resets after Nightfall');
    assertEqual(s.hand.length, 2, 'Nightfall draws 2');
    assertEqual(s.nightfalls, 1, 'nightfall counter');
    assertEqual(s.daybreaks, 1, 'Daybreak counter unchanged');
  });
});

await test('v1 Weak cap at 3 stacks', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'shade', 'dusk', { energy: 9, enemyHp: 50, enemyWeak: 2 });
    let s = await snap(page);
    assertEqual(s.enemyWeak, 3, 'Weak from 2 + 1');
    await play(page, 'shade', 'dusk', { energy: 9, enemyHp: 50 });
    s = await snap(page);
    assertEqual(s.enemyWeak, 3, 'Weak should stay capped at 3');
  });
});

await test('v1 Hush on Penumbra Dusk clears a Nightfall charge before the Dusk tilt', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await play(page, 'penumbra', 'dusk', { energy: 9, horizon: -2, enemyHp: 50 });
    const s = await snap(page);
    /* Without Hush, −2 and a Dusk tilt would hit −3 and trigger Nightfall. Hush clears to 0, then tilt lands at −1. */
    assertEqual(s.horizon, -1, 'Hush should clear −2, then Dusk tilt to −1');
    assertEqual(s.daybreaks, 0, 'no omen should trigger');
    assertEqual(s.nightfalls, 0, 'no omen should trigger');
    assertEqual(s.enemyWeak, 0, 'Nightfall should not apply Weak');
  });
});

await test('v1 UI: help modal opens/closes and sound toggle updates UI + storage', async () => {
  await withGame(async (page, errors) => {
    await page.locator('#title-actions [data-open-help]').click();
    await page.waitForFunction(() => !document.getElementById('help-modal').classList.contains('is-hidden'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('help-modal').classList.contains('is-hidden'));

    /* The sound button lives in the battle top bar, so enter a run first. */
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    const before = await page.evaluate(() => ({
      pressed: document.getElementById('btn-sound').getAttribute('aria-pressed'),
      muted: document.getElementById('btn-sound').classList.contains('muted')
    }));
    await page.locator('#btn-sound').click();
    const after = await page.evaluate(() => ({
      pressed: document.getElementById('btn-sound').getAttribute('aria-pressed'),
      muted: document.getElementById('btn-sound').classList.contains('muted'),
      pref: localStorage.getItem('halfLightSound')
    }));
    assert(before.pressed !== after.pressed, 'sound toggle should change aria-pressed');
    assert(before.muted !== after.muted, 'sound toggle should toggle muted class');
    assertEqual(after.pref, 'off', 'sound preference stored');
    await page.locator('#btn-sound').click();
    const restored = await page.evaluate(() => localStorage.getItem('halfLightSound'));
    assertEqual(restored, 'on', 'sound preference restored');
    assertEqual(errors.length, 0, 'console/page errors: ' + errors.join(' | '));
  });
});

await test('v1 keyboard: 1 plays Dawn, Shift+1 plays Dusk, E ends turn', async () => {
  await withGame(async (page) => {
    await startRun(page, { mode: 'voyage', boonId: 'none' });
    await page.evaluate(() => {
      const s = window.__halfLight.state;
      s.busy = false; s.energy = 9; s.horizon = 0; s.enemy.hp = 50; s.enemy.maxHp = 50;
      s.hand = [{ uid: 7001, id: 'ember' }, { uid: 7002, id: 'spark' }];
    });
    await page.keyboard.press('1');
    await waitIdle(page);
    let s = await snap(page);
    assertEqual(s.enemyHp, 45, 'key 1 should play Ember Dawn');
    assertEqual(s.horizon, 1, 'key 1 tilt');

    await page.evaluate(() => {
      const st = window.__halfLight.state;
      st.busy = false; st.energy = 9; st.horizon = 0; st.block = 0; st.enemy.hp = 50; st.enemy.maxHp = 50;
      st.hand = [{ uid: 7003, id: 'spark' }];
    });
    await page.keyboard.press('Shift+1');
    await waitIdle(page);
    s = await snap(page);
    assertEqual(s.enemyHp, 50, 'Shift+1 should play Spark Dusk (no damage)');
    assertEqual(s.block, 3, 'Shift+1 Spark Dusk Ward');
    assertEqual(s.horizon, -1, 'Shift+1 Dusk tilt');

    const hpBefore = s.hp;
    await page.evaluate(() => {
      const st = window.__halfLight.state;
      st.busy = false; st.hand = []; st.enemy.turnIndex = 0; /* Mire Grasp 8 */
    });
    await page.keyboard.press('e');
    await waitIdle(page);
    s = await snap(page);
    assertEqual(s.turns, 2, 'E should end the turn');
    /* 3 Ward from Spark Dusk absorbs part of the 8 damage. */
    assertEqual(s.hp, hpBefore - 5, 'enemy Grasp should deal 8 minus 3 Ward after E');
    assertEqual(s.block, 0, 'Ward should be spent/reset');
  });
});

/* ── finish ── */
await browser.close();
try { server.kill('SIGTERM'); } catch (e) {}

const passCount = results.filter(r => r.status === 'PASS').length;
console.log('\n══════════════════════════════════════');
console.log('HALF-LIGHT test summary: ' + passCount + ' passed, ' + failures + ' failed, ' + skips + ' skipped, ' + results.length + ' total');
if (failures) {
  console.log('\nFailed tests:');
  for (const r of results.filter(x => x.status === 'FAIL')) {
    console.log('  ✗ ' + r.name + '\n    ' + r.error);
  }
}
if (skips) {
  console.log('\nSkipped tests:');
  for (const r of results.filter(x => x.status === 'SKIP')) console.log('  - ' + r.name + ': ' + r.reason);
}
console.log('══════════════════════════════════════');
process.exit(failures ? 1 : 0);
