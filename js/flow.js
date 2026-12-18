/* ───────────────── HALF-LIGHT · combat flow, rewards & wiring ───────────────── */
'use strict';

let helpOpen = false;
let helpReturnFocus = null;

const SAVE_KEY = 'halfLightSave';
const NIGHTMARE_KEY = 'halfLightNightmareUnlocked';
const DAILY_KEY = 'halfLightDailyBest';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ── storage helpers ── */
function loadBest() {
  try {
    const raw = localStorage.getItem('halfLightBest');
    if (raw) { const b = JSON.parse(raw); if (b && typeof b.hp === 'number' && typeof b.turns === 'number') return b; }
  } catch (e) {}
  return null;
}
function saveBest() { try { localStorage.setItem('halfLightBest', JSON.stringify(bestRun)); } catch (e) {} }
function readSoundPref() { try { return localStorage.getItem('halfLightSound') !== 'off'; } catch (e) { return true; } }
function saveSoundPref(on) { try { localStorage.setItem('halfLightSound', on ? 'on' : 'off'); } catch (e) {} }

function getDailyDate() {
  try { return new Date().toISOString().slice(0, 10); } catch (e) { return '2026-01-01'; }
}
function formatDailyDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!m) return 'Today';
  const mi = parseInt(m[2], 10) - 1;
  return (MONTHS[mi] || '') + ' ' + parseInt(m[3], 10);
}
function isNightmareUnlocked() {
  try { if (localStorage.getItem(NIGHTMARE_KEY) === '1') return true; } catch (e) {}
  return !!(bestRun && bestRun.wins > 0);
}
function unlockNightmare() { try { localStorage.setItem(NIGHTMARE_KEY, '1'); } catch (e) {} }

function loadDailyBest() {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (raw) { const d = JSON.parse(raw); if (d && typeof d.date === 'string' && typeof d.hp === 'number' && typeof d.turns === 'number') return d; }
  } catch (e) {}
  return null;
}
function saveDailyBest(rec) { try { localStorage.setItem(DAILY_KEY, JSON.stringify(rec)); } catch (e) {} }
function betterDaily(rec, prev) {
  if (!prev || prev.date !== rec.date) return true;
  if (!!rec.won !== !!prev.won) return !!rec.won;
  if (rec.won) return rec.hp > prev.hp || (rec.hp === prev.hp && rec.turns < prev.turns);
  return rec.turns > prev.turns;
}

function validSave(s) {
  return !!(s && s.v === 2 && s.mode === 'voyage' && typeof s.battle === 'number' && s.battle >= 1 && s.battle < ENEMIES.length &&
    Array.isArray(s.deck) && s.deck.length > 0 && s.deck.every(function (id) { return !!CARDS[id]; }) &&
    typeof s.hp === 'number' && s.hp > 0 && typeof s.maxHp === 'number' && s.maxHp >= s.hp && s.stats && typeof s.stats === 'object');
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (validSave(s)) return s;
    localStorage.removeItem(SAVE_KEY);
  } catch (e) { try { localStorage.removeItem(SAVE_KEY); } catch (e2) {} }
  return null;
}
function hasSave() { return !!loadSave(); }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
function saveRun(nextBattle) {
  if (!S || S.mode !== 'voyage') return;
  const next = nextBattle == null ? S.battle + 1 : nextBattle;
  if (next >= ENEMIES.length) return;
  const snap = {
    v: 2, mode: S.mode, boon: S.boon, deck: S.deck.slice(), hp: S.hp, maxHp: S.maxHp,
    battle: next, seed: S.seed, dailyDate: S.dailyDate, purged: S.purged.slice(),
    foesFelled: S.foesFelled.slice(), stats: Object.assign({}, S.stats), savedAt: Date.now()
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); } catch (e) {}
}

function updateBestLine() {
  if (bestRun) { D['best-line'].hidden = false; D['best-line'].textContent = 'Best dawn — ' + bestRun.hp + ' Resolve left · ' + bestRun.turns + ' turns'; }
  else D['best-line'].hidden = true;
}
function updateTitleButtons() {
  if (D['btn-continue']) D['btn-continue'].hidden = !hasSave();
  const unlocked = isNightmareUnlocked();
  if (D['btn-nightmare']) {
    D['btn-nightmare'].classList.toggle('locked', !unlocked);
    D['btn-nightmare'].setAttribute('aria-disabled', String(!unlocked));
  }
  if (D['nightmare-note']) D['nightmare-note'].textContent = unlocked ? 'Hard mode' : 'Locked — win a Voyage';
  if (D['daily-date']) D['daily-date'].textContent = formatDailyDate(getDailyDate());
}
function updateSoundButton() {
  D['btn-sound'].classList.toggle('muted', !Sound.enabled);
  D['btn-sound'].setAttribute('aria-pressed', String(!Sound.enabled));
  D['btn-sound'].setAttribute('aria-label', Sound.enabled ? 'Mute sound' : 'Turn sound on');
}

/* ── events ── */
function emit(type, extra) {
  try {
    document.dispatchEvent(new CustomEvent('half-light:event', { detail: Object.assign({ type: type }, extra || {}) }));
  } catch (e) {}
}

/* ── screens ── */
function hideOverlays() {
  D['reward-screen'].classList.add('is-hidden');
  D['end-screen'].classList.add('is-hidden');
  D['help-modal'].classList.add('is-hidden');
  if (D['boon-screen']) D['boon-screen'].classList.add('is-hidden');
  helpOpen = false;
  D['fx-layer'].innerHTML = '';
  D['toast'].classList.remove('show');
}
function showTitle() {
  S = newState();
  hideOmenBanner();
  hideOverlays();
  D.game.classList.add('is-hidden');
  D.title.classList.remove('is-hidden');
  updateBestLine();
  updateTitleButtons();
}

function applyBoon(id) {
  const b = BOONS.find(function (x) { return x.id === id; });
  if (!b) return false;
  S.boon = id;
  if (id === 'emberheart') {
    S.maxHp += 8;
    S.hp = Math.min(S.maxHp, S.hp + 8);
  }
  emit('boon-chosen', { id: id });
  return true;
}

function beginRun(boonId) {
  if (D['boon-screen']) D['boon-screen'].classList.add('is-hidden');
  D.title.classList.add('is-hidden');
  D.game.classList.remove('is-hidden');
  if (boonId) applyBoon(boonId);
  emit('run-start', { mode: S.mode, boon: S.boon, dailyDate: S.dailyDate });
  Sound.play('reward');
  startBattle(0);
}

function startRun(options) {
  const hasOpts = !!(options && typeof options === 'object');
  const opts = hasOpts ? options : {};
  const mode = opts.mode === 'nightmare' || opts.mode === 'daily' ? opts.mode : 'voyage';
  const dailyDate = mode === 'daily' ? (opts.date || getDailyDate()) : null;
  Sound.init();
  hideOverlays();
  D.title.classList.add('is-hidden');
  S = newState();
  S.mode = mode;
  S.dailyDate = dailyDate;
  S.seed = mode === 'daily' ? 'daily:' + dailyDate : null;
  S._rng = mode === 'daily' ? makeRng(S.seed) : null;
  S.stats = { turns: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, omens: 0, daybreaks: 0, nightfalls: 0, healed: 0 };
  UID = 0;

  /* No arguments: quick Voyage with no boon (keeps the v1 debug API working). */
  if (!hasOpts) { beginRun(null); return; }

  if (Object.prototype.hasOwnProperty.call(opts, 'boonId')) {
    const id = opts.boonId;
    if (id && id !== 'none' && BOONS.some(function (b) { return b.id === id; })) { beginRun(id); return; }
    beginRun(null);
    return;
  }

  /* Show the Boon overlay and wait for chooseBoon(). */
  S.screen = 'boon';
  D.game.classList.add('is-hidden');
  renderBoons();
  D['boon-screen'].classList.remove('is-hidden');
  D['boon-screen'].scrollTop = 0;
  Sound.play('ui');
  const first = D['boon-grid'].querySelector('.boon-card');
  if (first) first.focus({ preventScroll: true });
}

function chooseBoon(index) {
  if (!S || S.screen !== 'boon') return;
  const b = BOONS[index];
  if (!b) return;
  D['boon-screen'].classList.add('is-hidden');
  D.title.classList.add('is-hidden');
  D.game.classList.remove('is-hidden');
  applyBoon(b.id);
  emit('run-start', { mode: S.mode, boon: S.boon, dailyDate: S.dailyDate });
  Sound.play('reward');
  startBattle(0);
}

function continueRun() {
  const snap = loadSave();
  if (!snap) return false;
  Sound.init();
  hideOverlays();
  D.title.classList.add('is-hidden');
  S = newState();
  S.mode = snap.mode;
  S.boon = snap.boon || null;
  S.deck = snap.deck.slice();
  S.hp = snap.hp;
  S.maxHp = snap.maxHp;
  S.purged = Array.isArray(snap.purged) ? snap.purged.slice() : [];
  S.foesFelled = Array.isArray(snap.foesFelled) ? snap.foesFelled.slice() : [];
  S.seed = snap.seed || null;
  S.dailyDate = snap.dailyDate || null;
  S._rng = null;
  S.stats = Object.assign({ turns: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, omens: 0, daybreaks: 0, nightfalls: 0, healed: 0 }, snap.stats);
  UID = 0;
  D.game.classList.remove('is-hidden');
  Sound.play('reward');
  startBattle(snap.battle);
  return true;
}

function handSize() { return HAND_SIZE + (S.boon === 'lantern' ? 1 : 0); }

function startBattle(index) {
  const def = ENEMIES[index];
  const nightmare = S.mode === 'nightmare';
  const hp = nightmare ? Math.ceil(def.hp * NIGHTMARE_HP_MULT) : def.hp;
  const pattern = nightmare ? def.pattern.map(function (it) {
    return Object.assign({}, it, it.dmg ? { dmg: Math.ceil(it.dmg * NIGHTMARE_DMG_MULT) } : {});
  }) : def.pattern;
  S.battle = index;
  S.enemy = { id: def.id, numeral: def.numeral, name: def.name, epithet: def.epithet, hp: hp, maxHp: hp, block: 0, weak: 0, turnIndex: 0, pattern: pattern };
  S.draw = shuffle(S.deck, S._rng || Math.random);
  S.discard = [];
  S.hand = [];
  S.energy = BASE_ENERGY + (S.boon === 'twinflame' ? 1 : 0);
  S.block = 0;
  S.horizon = S.boon === 'horizon' ? 1 : 0;
  S.turn = 1;
  S.busy = false;
  S.screen = 'battle';
  S.echoNext = false;
  S.echoBoonUsed = false;
  S.dawnBonus = 0;
  S.duskBonus = 0;
  S.thornUsed = false;
  S._artId = null;
  S._intro = def.intro;
  S._introToken = (S._introToken || 0) + 1;
  const introToken = S._introToken;
  setTimeout(function () {
    if (S && S.enemy && S.enemy.id === def.id && S._introToken === introToken && S._intro) {
      S._intro = null;
      D['enemy-epithet'].textContent = S.enemy.epithet;
      D['enemy-epithet'].classList.remove('intro');
    }
  }, 3200);
  S.stats.turns += 1;
  S.rewardChoices = [];
  D['reward-screen'].classList.add('is-hidden');
  D['end-screen'].classList.add('is-hidden');
  D['fx-layer'].innerHTML = '';
  emit('foe-seen', { id: def.id });
  drawCards(handSize());
  renderAll({ deal: true });
  scrollHandStart();
  if (!FAST && D['enemy-art'].animate) {
    D['enemy-art'].animate([
      { opacity: 0, transform: 'translateY(-16px) scale(.92)', filter: 'blur(7px)' },
      { opacity: 1, transform: 'none', filter: 'blur(0)' }
    ], { duration: 680, easing: 'cubic-bezier(.16,.84,.32,1)' });
  }
}

function scrollHandStart() { if (D['hand-wrap']) D['hand-wrap'].scrollLeft = 0; }

/* ── deck helpers ── */
function drawCards(n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (S.hand.length >= HAND_LIMIT) break;
    if (!S.draw.length) {
      if (!S.discard.length) break;
      S.draw = shuffle(S.discard, S._rng || Math.random); S.discard = [];
    }
    const id = S.draw.pop();
    S.hand.push({ uid: ++UID, id: id });
    drawn++;
  }
  return drawn;
}

function rollRewards() {
  const rng = S._rng || Math.random;
  const rare = REWARD_RARES[Math.floor(rng() * REWARD_RARES.length)];
  const commons = shuffle(REWARD_COMMONS, rng).slice(0, 2);
  return shuffle([rare].concat(commons), rng);
}

/* ── core combat ── */
function applyWeak(n) { S.enemy.weak = Math.min(WEAK_CAP, S.enemy.weak + n); }

function purgePlayedCard(id) {
  const di = S.deck.indexOf(id);
  if (di >= 0) S.deck.splice(di, 1);
  const ci = S.discard.indexOf(id);
  if (ci >= 0) S.discard.splice(ci, 1);
  S.purged.push(id);
}

async function playCard(index, side, opts) {
  if (!S || S.screen !== 'battle' || S.busy) return;
  const entry = S.hand[index]; if (!entry) return;
  const def = CARDS[entry.id]; const fx = def && def[side]; if (!fx) return;
  const isEchoCopy = !!(opts && opts.isEchoCopy);
  if (!isEchoCopy && S.energy < def.cost) { Sound.play('error'); pulseClass(D.energy, 'deny'); return; }

  const echoBoon = !isEchoCopy && S.boon === 'echo' && !S.echoBoonUsed;
  const echoCard = !isEchoCopy && S.echoNext;
  const willEcho = echoBoon || echoCard;
  if (echoBoon) S.echoBoonUsed = true;
  if (echoCard) S.echoNext = false;

  S.busy = true;
  const cardEl = D.hand.querySelector('.card[data-index="' + index + '"]');
  flyCard(cardEl, side);
  S.energy -= isEchoCopy ? 0 : def.cost;
  S.hand.splice(index, 1);
  const purge = !!(fx.purge || def.purge);
  if (!purge) S.discard.push(entry.id);
  S.stats.cardsPlayed += 1;
  resetPreview();
  renderAll({});
  Sound.play(side === 'dawn' ? 'playDawn' : 'playDusk');
  emit('card-played', { id: entry.id, side: side });
  await wait(120);
  await resolveEffects(fx, side, { isEchoCopy: isEchoCopy });
  if (purge) purgePlayedCard(entry.id);
  if (S.enemy.hp <= 0) { await winBattle(); return; }
  const push = tiltPush(fx);
  await shiftHorizon(side === 'dawn' ? push : -push, 'player');
  if (S.enemy.hp <= 0) { await winBattle(); return; }
  if (S.hp <= 0) { await loseBattle(); return; }
  if (willEcho) { await playEchoCopy(entry.id, side); return; }
  S.busy = false;
  renderAll({});
}

async function playEchoCopy(id, side) {
  const def = CARDS[id]; const fx = def && def[side];
  if (!fx) { S.busy = false; renderAll({}); return; }
  S.stats.cardsPlayed += 1;
  renderAll({});
  Sound.play(side === 'dawn' ? 'playDawn' : 'playDusk');
  emit('card-played', { id: id, side: side });
  await wait(80);
  await resolveEffects(fx, side, { isEchoCopy: true });
  if (S.enemy.hp <= 0) { await winBattle(); return; }
  const push = tiltPush(fx);
  await shiftHorizon(side === 'dawn' ? push : -push, 'player');
  if (S.enemy.hp <= 0) { await winBattle(); return; }
  if (S.hp <= 0) { await loseBattle(); return; }
  S.busy = false;
  renderAll({});
}

async function resolveEffects(fx, side, opts) {
  const o = opts || {};
  const dawnBonus = side === 'dawn' ? (S.boon === 'sunstone' ? 2 : 0) + S.dawnBonus : 0;
  const duskBlock = side === 'dusk' && S.boon === 'moonwell' ? 2 : 0;
  const duskWeak = side === 'dusk' ? S.duskBonus : 0;

  if (fx.selfDmg) {
    const before = S.hp;
    S.hp = Math.max(1, S.hp - fx.selfDmg);
    const lost = before - S.hp;
    renderStats(); renderHand({});
    if (lost > 0) { floatText(D['player-hp-text'], '−' + lost + ' Resolve', 'hurt', -12); pulseClass(D.playerZone, 'hit'); Sound.play('hurt'); }
    await wait(160);
  }
  if (fx.energy) {
    const before = S.energy;
    S.energy = Math.min(ENERGY_CAP, S.energy + fx.energy);
    const gained = S.energy - before;
    renderStats(); renderHand({});
    floatText(D.energy, '+' + gained + ' Light', 'energy', 16);
    Sound.play('energy');
    await wait(190);
  }
  if (fx.block || duskBlock) {
    const b = (fx.block || 0) + duskBlock;
    S.block += b;
    renderStats(); renderControls();
    floatText(D['player-block'], '+' + b + ' Ward', 'block', 20);
    pulseClass(D['player-block'], 'bump');
    Sound.play('block');
    await wait(190);
  }
  if (fx.weak || duskWeak) {
    const w = (fx.weak || 0) + duskWeak;
    applyWeak(w);
    renderEnemy(); renderIntent();
    floatText(D['enemy-art'], 'Weak +' + w, 'weak', 30);
    Sound.play('weak');
    await wait(190);
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    const amount = fx.dmg + dawnBonus;
    for (let h = 0; h < hits; h++) {
      await damageEnemy(amount);
      if (S.enemy.hp <= 0) return;
      if (hits > 1) await wait(110);
    }
  }
  if (fx.draw) {
    const got = drawCards(fx.draw);
    renderAll({});
    floatText(D['draw-count'], got ? '+' + got + ' card' + (got > 1 ? 's' : '') : 'Deck empty', 'draw', 46);
    if (got) Sound.play('draw');
    await wait(190);
  }
  if (fx.heal) {
    const before = S.hp;
    S.hp = Math.min(S.maxHp, S.hp + fx.heal);
    const got = S.hp - before;
    S.stats.healed += got;
    renderStats(); renderHand({});
    if (got > 0) { floatText(D['player-hp-text'], '+' + got + ' Resolve', 'block', -12); Sound.play('energy'); }
    await wait(190);
  }
  if (fx.hush) {
    S.horizon = 0;
    renderHorizon();
    floatText(D['horizon-marker'], 'Hushed', 'info', 0);
    pulseClass(D['horizon-marker'], 'previewing');
    Sound.play('hush');
    await wait(300);
  }
  if (fx.dawnDamageBonus) S.dawnBonus += fx.dawnDamageBonus;
  if (fx.duskWeakBonus) S.duskBonus += fx.duskWeakBonus;
  if (fx.echo && !o.isEchoCopy) S.echoNext = true;
}

async function damageEnemy(amount) {
  if (S.enemy.hp <= 0) return;
  const absorbed = Math.min(S.enemy.block, amount);
  S.enemy.block -= absorbed;
  const dmg = amount - absorbed;
  S.enemy.hp = Math.max(0, S.enemy.hp - dmg);
  S.stats.damageDealt += dmg;
  const art = D['enemy-art'];
  renderEnemy(); renderIntent();
  pulseClass(art, 'hit');
  if (dmg > 0) {
    floatText(art, '−' + dmg, 'dmg' + (dmg >= 10 ? ' big' : ''), -14);
    Sound.play('dmg');
  } else if (absorbed > 0) {
    floatText(art, 'Warded', 'block', 0);
    Sound.play('block');
  }
  await wait(200);
}

async function shiftHorizon(delta, source) {
  S.horizon += delta;
  renderHorizon();
  const m = D['horizon-marker'];
  if (!FAST && m.animate) m.animate([{ transform: 'translate(-50%,-50%) scale(1.28)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 260, easing: 'ease-out' });
  await wait(300);
  if (S.horizon >= DAWN_AT) await triggerOmen('daybreak');
  else if (S.horizon <= NIGHT_AT) await triggerOmen('nightfall');
}

async function triggerOmen(kind) {
  const day = kind === 'daybreak';
  S.stats.omens += 1;
  if (day) S.stats.daybreaks += 1; else S.stats.nightfalls += 1;
  emit('omen', { kind: kind });
  showOmenBanner(kind);
  Sound.play(day ? 'omenDay' : 'omenNight');
  const m = D['horizon-marker'];
  if (!FAST && m.animate) m.animate([{ transform: 'translate(-50%,-50%) scale(1.55)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 520, easing: 'cubic-bezier(.2,1.4,.3,1)' });
  await wait(680);
  hideOmenBanner();
  await wait(170);
  S.horizon = 0;
  renderHorizon();
  if (day) {
    await damageEnemy(OMEN_DAY.dmg);
    S.block += OMEN_DAY.block;
    renderStats(); renderControls();
    floatText(D['player-block'], '+' + OMEN_DAY.block + ' Ward', 'block', 22);
    Sound.play('block');
    await wait(170);
  } else {
    applyWeak(OMEN_NIGHT.weak);
    renderEnemy(); renderIntent();
    floatText(D['enemy-art'], 'Weak +' + OMEN_NIGHT.weak, 'weak', 34);
    Sound.play('weak');
    await wait(180);
    const got = drawCards(OMEN_NIGHT.draw);
    renderAll({});
    floatText(D['draw-count'], '+' + got + ' cards', 'draw', 46);
    if (got) Sound.play('draw');
    await wait(170);
  }
  renderAll({});
}

async function attackPlayer(amount) {
  const absorbed = Math.min(S.block, amount);
  S.block -= absorbed;
  let dmg = amount - absorbed;
  let thorned = false;
  if (dmg > 0) {
    if (S.hp - dmg <= 0 && S.boon === 'thorn' && !S.thornUsed) {
      S.thornUsed = true;
      thorned = true;
      const lost = Math.max(0, S.hp - 1);
      S.hp = 1;
      S.stats.damageTaken += lost;
    } else {
      S.hp = Math.max(0, S.hp - dmg);
      S.stats.damageTaken += dmg;
    }
  }
  renderStats(); renderHand({});
  pulseClass(D.playerZone, 'hit');
  if (absorbed > 0) floatText(D['player-block'], 'Ward −' + absorbed, 'block', 28);
  if (dmg > 0) {
    floatText(D['player-hp-text'], thorned ? 'Thornwake' : '−' + dmg, thorned ? 'block' : 'hurt' + (dmg >= 10 ? ' big' : ''), -22);
    Sound.play(thorned ? 'block' : 'hurt');
    if (thorned) showToast('Thornwake holds you at 1 Resolve.');
  } else if (absorbed > 0) Sound.play('block');
  await wait(240);
}

async function enemyTurn() {
  const e = S.enemy; if (!e) return;
  const it = e.pattern[e.turnIndex % e.pattern.length];
  e.block = 0;
  renderAll({});
  await wait(340);
  Sound.play('enemyAttack');
  if (!FAST && D['enemy-art'].animate) {
    const atk = !!it.dmg;
    D['enemy-art'].animate(atk ? [
      { transform: 'translateY(0) scale(1)' }, { transform: 'translateY(15px) scale(1.045)', offset: 0.45 }, { transform: 'translateY(0) scale(1)' }
    ] : [
      { transform: 'scale(1)' }, { transform: 'scale(1.035)', offset: 0.5 }, { transform: 'scale(1)' }
    ], { duration: atk ? 380 : 460, easing: 'ease-in-out' });
  }
  if (it.block) {
    e.block += it.block;
    renderAll({});
    floatText(D['enemy-art'], '+' + it.block + ' Ward', 'block', -32);
    Sound.play('block');
    await wait(250);
  }
  if (it.hush) {
    S.horizon = 0;
    renderHorizon();
    floatText(D['horizon-marker'], 'Hushed', 'info', 0);
    pulseClass(D['horizon-marker'], 'previewing');
    Sound.play('hush');
    await wait(380);
  }
  if (it.tilt) {
    await shiftHorizon(it.tilt, 'enemy');
    if (S.enemy.hp <= 0) { await winBattle(); return; }
  }
  if (it.dmg) {
    const d = enemyHitValue(it.dmg);
    const hits = it.hits || 1;
    for (let h = 0; h < hits; h++) {
      await attackPlayer(d);
      if (S.hp <= 0) { await loseBattle(); return; }
      if (hits > 1) await wait(140);
    }
  }
  if (e.weak > 0) e.weak -= 1;
  e.turnIndex = (e.turnIndex + 1) % e.pattern.length;
  renderAll({});
  await wait(260);
  if (S.hp <= 0) { await loseBattle(); return; }
  startPlayerTurn();
}

function startPlayerTurn() {
  S.turn += 1;
  S.stats.turns += 1;
  S.block = 0;
  S.energy = BASE_ENERGY;
  S.echoNext = false;
  S.echoBoonUsed = false;
  S.dawnBonus = 0;
  S.duskBonus = 0;
  drawCards(handSize());
  S.busy = false;
  renderAll({ deal: true });
  scrollHandStart();
  Sound.play('draw');
}

async function endTurn() {
  if (!S || S.screen !== 'battle' || S.busy) return;
  S.busy = true;
  resetPreview();
  for (let i = 0; i < S.hand.length; i++) S.discard.push(S.hand[i].id);
  S.hand = [];
  renderAll({});
  Sound.play('ui');
  await wait(260);
  await enemyTurn();
}

/* ── battle endings & rewards ── */
async function winBattle() {
  S.busy = true;
  hideOmenBanner();
  renderControls();
  await wait(480);
  const def = ENEMIES[S.battle];
  if (S.foesFelled.indexOf(def.id) < 0) S.foesFelled.push(def.id);
  emit('foe-felled', { id: def.id });
  if (S.battle >= ENEMIES.length - 1) { finishRun(true); return; }
  const heal = S.mode === 'nightmare' ? NIGHTMARE_HEAL : HEAL_BETWEEN;
  const before = S.hp;
  S.hp = Math.min(S.maxHp, S.hp + heal);
  const healed = S.hp - before;
  S.stats.healed += healed;
  S.rewardChoices = rollRewards();
  S.screen = 'reward';
  saveRun(S.battle + 1);
  D['reward-eyebrow'].textContent = def.fallLine;
  D['reward-title'].textContent = 'Take a thread of light.';
  D['reward-sub'].textContent = (healed > 0 ? 'You catch your breath. +' + healed + ' Resolve. ' : 'You are already whole. ') + 'Choose one card to add to your deck.';
  renderRewardCards();
  renderAll({});
  D['reward-screen'].classList.remove('is-hidden');
  D['reward-screen'].scrollTop = 0;
  Sound.play('reward');
}

function chooseReward(index) {
  if (!S || S.screen !== 'reward') return;
  const id = S.rewardChoices[index]; if (!id) return;
  S.deck.push(id);
  emit('card-added', { id: id });
  S.rewardChoices = [];
  D['reward-screen'].classList.add('is-hidden');
  saveRun(S.battle + 1);
  Sound.play('reward');
  startBattle(S.battle + 1);
}

function skipReward() {
  if (!S || S.screen !== 'reward') return;
  S.rewardChoices = [];
  D['reward-screen'].classList.add('is-hidden');
  saveRun(S.battle + 1);
  Sound.play('ui');
  startBattle(S.battle + 1);
}

async function loseBattle() {
  S.busy = true;
  hideOmenBanner();
  renderControls();
  await wait(560);
  finishRun(false);
}

function finishRun(won) {
  hideOmenBanner();
  D['reward-screen'].classList.add('is-hidden');
  S.busy = true;
  S.screen = won ? 'win' : 'lose';
  S.screenGroup = 'end';
  clearSave();
  D.endPanel.classList.toggle('is-loss', !won);
  const foes = S.foesFelled.length;
  const total = ENEMIES.length;
  if (won) {
    D['end-eyebrow'].textContent = 'The crown is ash';
    D['end-title'].textContent = 'You brought the dawn.';
    D['end-story'].textContent = 'The Hollow King falls. Above the broken throne, the sky finally chooses a colour — and it is yours.';
    Sound.play('win');
  } else {
    D['end-eyebrow'].textContent = 'The sky goes quiet';
    D['end-title'].textContent = 'The dark takes the lantern.';
    D['end-story'].textContent = 'Your Resolve gives out, but the Horizon remembers you. Every duel teaches a new way to tilt the sky. Rise and try again.';
    Sound.play('lose');
  }
  D['end-stats'].innerHTML =
    '<div class="end-stat"><b>' + foes + ' / ' + total + '</b><span>Foes felled</span></div>' +
    '<div class="end-stat"><b>' + S.stats.turns + '</b><span>Turns taken</span></div>' +
    '<div class="end-stat"><b>' + S.stats.cardsPlayed + '</b><span>Cards played</span></div>' +
    '<div class="end-stat"><b>' + S.stats.omens + '</b><span>Omens called</span></div>';

  if (S.mode === 'daily') {
    const rec = { date: S.dailyDate, hp: S.hp, turns: S.stats.turns, won: !!won };
    const prev = loadDailyBest();
    const better = betterDaily(rec, prev);
    if (better) saveDailyBest(rec);
    const best = better ? rec : prev;
    D['end-best'].textContent = best && best.won
      ? 'Daily best — ' + best.hp + ' Resolve left · ' + best.turns + ' turns.'
      : 'Daily run logged — no dawn yet.';
  } else {
    if (won) {
      const prev = bestRun;
      const better = !prev || S.hp > prev.hp || (S.hp === prev.hp && S.stats.turns < prev.turns);
      const wins = (prev && prev.wins ? prev.wins : 0) + 1;
      if (better) { bestRun = { hp: S.hp, turns: S.stats.turns, at: Date.now(), wins: wins }; saveBest(); }
      else if (prev) { prev.wins = wins; saveBest(); }
      if (S.mode === 'voyage' || S.mode === 'nightmare') unlockNightmare();
      D['end-best'].textContent = better
        ? 'A new best dawn — ' + S.hp + ' Resolve left · ' + S.stats.turns + ' turns.'
        : 'Best dawn — ' + bestRun.hp + ' Resolve left · ' + bestRun.turns + ' turns.';
    } else {
      D['end-best'].textContent = bestRun
        ? 'Best dawn so far — ' + bestRun.hp + ' Resolve left · ' + bestRun.turns + ' turns.'
        : 'No dawn claimed yet. The night is young.';
    }
  }
  updateBestLine();
  updateTitleButtons();
  emit('run-end', {
    won: !!won, mode: S.mode, hp: S.hp, turns: S.stats.turns, cardsPlayed: S.stats.cardsPlayed,
    omens: S.stats.omens, daybreaks: S.stats.daybreaks, nightfalls: S.stats.nightfalls,
    boon: S.boon, dailyDate: S.dailyDate, foesFelled: S.foesFelled.slice()
  });
  D['end-screen'].classList.remove('is-hidden');
  D['end-screen'].scrollTop = 0;
}

/* ── help ── */
function openHelp() {
  if (helpOpen) return;
  helpReturnFocus = document.activeElement;
  helpOpen = true;
  D['help-modal'].classList.remove('is-hidden');
  D['help-modal'].scrollTop = 0;
  Sound.play('ui');
  D['btn-close-help'].focus({ preventScroll: true });
}
function closeHelp() {
  if (!helpOpen) return;
  helpOpen = false;
  D['help-modal'].classList.add('is-hidden');
  Sound.play('ui');
  if (helpReturnFocus && helpReturnFocus.focus) helpReturnFocus.focus({ preventScroll: true });
}

function soundUnlock() {
  if (!Sound.ctx) { Sound.enabled = readSoundPref(); Sound.init(); }
}
function toggleSound() {
  soundUnlock();
  Sound.setEnabled(!Sound.enabled);
  saveSoundPref(Sound.enabled);
  updateSoundButton();
  if (Sound.enabled) Sound.play('ui');
}

/* ── input ── */
function onKeyDown(e) {
  if (e.key === 'Escape') {
    if (helpOpen) { e.preventDefault(); closeHelp(); return; }
    if (S && S.screen === 'boon') { e.preventDefault(); showTitle(); return; }
    return;
  }
  if (helpOpen) return;
  if (!S) return;
  if (e.repeat) return;
  const targetBtn = e.target && e.target.closest ? e.target.closest('button, a, input, textarea, select') : null;

  if (S.screen === 'title') {
    if (e.key === 'Enter' && !targetBtn) { e.preventDefault(); startRun({ mode: 'voyage' }); }
    return;
  }
  if (S.screen === 'boon') {
    if (/^[1-8]$/.test(e.key)) { e.preventDefault(); chooseBoon(parseInt(e.key, 10) - 1); }
    return;
  }
  if (S.screen === 'reward') {
    if (/^[1-3]$/.test(e.key)) { e.preventDefault(); chooseReward(parseInt(e.key, 10) - 1); }
    return;
  }
  if (S.screen === 'win' || S.screen === 'lose') {
    if (e.key === 'Enter' && !targetBtn) { e.preventDefault(); startRun({ mode: S.mode || 'voyage' }); }
    return;
  }
  if (S.screen !== 'battle' || S.busy) return;
  if (e.code && /^Digit[1-8]$/.test(e.code)) {
    const n = parseInt(e.code.slice(5), 10) - 1;
    if (n < S.hand.length) { e.preventDefault(); playCard(n, e.shiftKey ? 'dusk' : 'dawn'); }
    return;
  }
  if (e.code === 'KeyE' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    endTurn();
  }
}

function bindEvents() {
  D['btn-begin'].addEventListener('click', function () { startRun({ mode: 'voyage' }); });
  D['btn-continue'].addEventListener('click', function () { if (!continueRun()) showToast('No saved run found.'); });
  D['btn-nightmare'].addEventListener('click', function () {
    if (!isNightmareUnlocked()) { Sound.play('error'); showToast('Win a Voyage first to unlock Nightmare.'); return; }
    startRun({ mode: 'nightmare' });
  });
  D['btn-daily'].addEventListener('click', function () { startRun({ mode: 'daily' }); });
  D['btn-boon-back'].addEventListener('click', function () { Sound.play('ui'); showTitle(); });
  D['btn-end'].addEventListener('click', endTurn);
  D['btn-sound'].addEventListener('click', toggleSound);
  D['btn-again'].addEventListener('click', function () { startRun({ mode: S && S.mode ? S.mode : 'voyage' }); });
  D['btn-title'].addEventListener('click', function () { Sound.play('ui'); showTitle(); });
  D['btn-skip-reward'].addEventListener('click', skipReward);

  D['boon-grid'].addEventListener('click', function (e) {
    const btn = e.target.closest('.boon-card'); if (!btn) return;
    chooseBoon(parseInt(btn.dataset.boonIndex, 10));
  });

  const openers = document.querySelectorAll('[data-open-help]');
  for (let i = 0; i < openers.length; i++) openers[i].addEventListener('click', openHelp);
  document.querySelectorAll('[data-close-help]').forEach(function (b) { b.addEventListener('click', closeHelp); });
  D['btn-close-help'].addEventListener('click', closeHelp);
  D['help-modal'].addEventListener('click', function (e) { if (e.target === D['help-modal']) closeHelp(); });

  D.hand.addEventListener('click', function (e) {
    const btn = e.target.closest('button.half'); if (!btn) return;
    const card = btn.closest('.card'); if (!card) return;
    const idx = parseInt(card.dataset.index, 10);
    if (isNaN(idx)) return;
    playCard(idx, btn.dataset.side);
  });

  D.hand.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    const btn = e.target.closest('.half'); if (!btn || btn.disabled) return;
    const card = btn.closest('.card'); if (!card) return;
    const def = CARDS[card.dataset.id]; const fx = def && def[btn.dataset.side];
    if (fx) previewOmen(btn.dataset.side, tiltPush(fx));
  });
  D.hand.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'touch') return;
    const from = e.target.closest('.half');
    const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.half') : null;
    if (from && from !== to) resetPreview();
  });
  D['hand-wrap'].addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') resetPreview(); });

  D['reward-cards'].addEventListener('click', function (e) {
    const btn = e.target.closest('.reward-pick'); if (!btn) return;
    chooseReward(parseInt(btn.dataset.rewardIndex, 10));
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointerdown', function () { if (!Sound.ctx) soundUnlock(); }, { passive: true });
}

/* ── boot ── */
function initApp() {
  cacheDom();
  bestRun = loadBest();
  Sound.enabled = readSoundPref();
  updateSoundButton();
  bindEvents();
  showTitle();
  initSky();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
else initApp();

/* Friendly window handle for debugging and automated tests. */
window.__halfLight = {
  get state() { return S; },
  startRun: startRun, showTitle: showTitle, playCard: playCard, endTurn: endTurn,
  chooseReward: chooseReward, skipReward: skipReward, previewOmen: previewOmen, resetPreview: resetPreview,
  startBattle: startBattle, openHelp: openHelp, closeHelp: closeHelp,
  chooseBoon: chooseBoon, continueRun: continueRun, hasSave: hasSave, clearSave: clearSave,
  getDailyDate: getDailyDate,
  CARDS: CARDS, ENEMIES: ENEMIES, BOONS: BOONS
};
