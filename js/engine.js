/* ───────────────── HALF-LIGHT · state, rendering & small effects ───────────────── */
'use strict';

const FAST = new URLSearchParams(location.search).has('fast') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function wait(ms) { return new Promise(function (res) { setTimeout(res, FAST ? 0 : ms); }); }
function byId(id) { return document.getElementById(id); }

const D = {};
const D_IDS = ['title-screen', 'title-actions', 'btn-begin', 'btn-continue', 'btn-nightmare', 'btn-daily', 'nightmare-note', 'daily-date', 'best-line', 'game', 'chapter-track', 'btn-sound', 'enemy-stage', 'enemy-chapter', 'enemy-name', 'enemy-epithet', 'enemy-figure', 'enemy-art', 'enemy-bar', 'enemy-hp-fill', 'enemy-hp-text', 'enemy-chips', 'intent-card', 'intent-name', 'intent-lines', 'omen-night', 'omen-day', 'horizon-state', 'horizon-track', 'horizon-marker', 'player-bar', 'player-hp-fill', 'player-hp-text', 'energy', 'player-block', 'player-block-text', 'draw-count', 'discard-count', 'hand', 'hand-wrap', 'hint-line', 'btn-end', 'toast', 'omen-banner', 'omen-title', 'omen-sub', 'boon-screen', 'boon-grid', 'boon-sub', 'btn-boon-back', 'reward-screen', 'reward-eyebrow', 'reward-title', 'reward-sub', 'reward-cards', 'btn-skip-reward', 'end-screen', 'end-eyebrow', 'end-title', 'end-story', 'end-stats', 'end-best', 'btn-again', 'btn-title', 'help-modal', 'btn-close-help', 'fx-layer', 'bg-wash', 'sky'];
function cacheDom() {
  for (let i = 0; i < D_IDS.length; i++) D[D_IDS[i]] = byId(D_IDS[i]);
  D.playerZone = document.querySelector('.player-zone');
  D.title = D['title-screen'];
  D.rewardPanel = document.querySelector('.reward-panel');
  D.endPanel = document.querySelector('.end-panel');
  D.helpPanel = document.querySelector('.help-panel');
}

let S = null;
let UID = 0;
let bestRun = null;
let toastTimer = null;

function newState() {
  const st = {
    screen: 'title', busy: false,
    mode: 'voyage', boon: null, seed: null, dailyDate: null, purged: [], foesFelled: [],
    battle: 0, hp: MAX_HP, maxHp: MAX_HP, deck: STARTER_DECK.slice(),
    draw: [], discard: [], hand: [], energy: BASE_ENERGY, block: 0, horizon: 0, turn: 1,
    enemy: null, rewardChoices: [],
    echoNext: false, echoBoonUsed: false, dawnBonus: 0, duskBonus: 0, thornUsed: false,
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, omens: 0, daybreaks: 0, nightfalls: 0, healed: 0 },
    _artId: null, _rng: null
  };
  /* Top-level counters mirror stats so tests and the Codex can read either. */
  ['turns', 'cardsPlayed', 'omens', 'daybreaks', 'nightfalls'].forEach(function (k) {
    Object.defineProperty(st, k, {
      enumerable: true,
      get: function () { return st.stats[k]; },
      set: function (v) { st.stats[k] = v; }
    });
  });
  return st;
}

function tiltPush(fx) {
  if (!fx) return 1;
  const base = fx.push != null ? fx.push : (fx.tilt != null ? Math.abs(fx.tilt) : 1);
  return base * (fx.doubleTilt ? 2 : 1);
}

/* ── rendering ── */
function renderAll(opts) {
  renderChapter();
  renderEnemy();
  renderIntent();
  renderHorizon();
  renderStats();
  renderHand(opts || {});
  renderControls();
}

function renderChapter() {
  let html = '';
  for (let i = 0; i < ENEMIES.length; i++) {
    const e = ENEMIES[i];
    const cls = i < S.battle ? 'done' : i === S.battle ? 'current' : '';
    html += '<div class="chapter-pip ' + cls + '"><span class="pip-dot"></span><span class="pip-name">' + e.short + '</span></div>';
  }
  D['chapter-track'].innerHTML = html;
}

function renderEnemy() {
  const e = S.enemy; if (!e) return;
  D['enemy-stage'].dataset.enemy = e.id;
  D['enemy-chapter'].textContent = 'Foe ' + e.numeral + ' of ' + (ENEMIES[ENEMIES.length - 1].numeral || ENEMIES.length);
  D['enemy-name'].textContent = e.name;
  D['enemy-epithet'].textContent = S._intro ? S._intro : e.epithet;
  D['enemy-epithet'].classList.toggle('intro', !!S._intro);
  if (S._artId !== e.id) { D['enemy-art'].innerHTML = ART[e.id] || ''; S._artId = e.id; }
  const pct = clamp(e.hp / e.maxHp * 100, 0, 100);
  D['enemy-hp-fill'].style.width = pct + '%';
  D['enemy-hp-text'].textContent = e.hp + ' / ' + e.maxHp;
  D['enemy-bar'].setAttribute('aria-valuemax', e.maxHp);
  D['enemy-bar'].setAttribute('aria-valuenow', e.hp);
  let chips = '';
  if (e.block > 0) chips += '<span class="chip chip-ward" title="Ward absorbs damage from your attacks.">' + miniIcon('shield') + 'Ward ' + e.block + '</span>';
  if (e.weak > 0) chips += '<span class="chip chip-weak" title="Weak cuts this foe\'s attack damage by 25%.">' + miniIcon('moon') + 'Weak ' + e.weak + '</span>';
  D['enemy-chips'].innerHTML = chips;
}

function enemyHitValue(base) { return S.enemy.weak > 0 ? Math.max(0, Math.floor(base * 0.75)) : base; }

function renderIntent() {
  const e = S.enemy; if (!e) return;
  const it = e.pattern[e.turnIndex % e.pattern.length];
  D['intent-name'].textContent = it.name;
  const lines = [];
  let threat = 0;
  if (it.dmg) {
    const d = enemyHitValue(it.dmg);
    threat += d * (it.hits || 1);
    const num = it.hits > 1 ? d + ' × ' + it.hits : String(d);
    lines.push('<div class="intent-line attack">' + miniIcon('sword') + '<span>' + num + ' damage</span>' + (e.weak > 0 && d !== it.dmg ? '<s>' + (it.dmg * (it.hits || 1)) + '</s>' : '') + '</div>');
  }
  if (it.block) lines.push('<div class="intent-line ward">' + miniIcon('shield') + '<span>Gain ' + it.block + ' Ward</span></div>');
  if (it.hush) lines.push('<div class="intent-line hush">' + miniIcon('hush') + '<span>Hush the Horizon</span></div>');
  if (it.tilt) lines.push('<div class="intent-line tilt">' + miniIcon(it.tilt > 0 ? 'sun' : 'moon') + '<span>Tilt ' + (it.tilt > 0 ? '+' : '−') + Math.abs(it.tilt) + ' to ' + (it.tilt > 0 ? 'Dawn' : 'Dusk') + '</span></div>');
  D['intent-lines'].innerHTML = lines.join('');
  D['intent-card'].classList.toggle('danger', threat >= 10);
  D['intent-card'].classList.toggle('is-weak', e.weak > 0 && !!it.dmg);
}

function renderHorizon() {
  if (!D['horizon-marker']) return;
  const h = S.horizon;
  D['horizon-marker'].style.setProperty('--f', ((clamp(h, -3, 3) + 3) / 6).toFixed(4));
  D['horizon-marker'].classList.toggle('is-dawn', h > 0);
  D['horizon-marker'].classList.toggle('is-dusk', h < 0);
  D['horizon-marker'].classList.remove('previewing');
  D['omen-day'].classList.remove('trigger-preview');
  D['omen-night'].classList.remove('trigger-preview');
  D['omen-day'].classList.toggle('near', h >= 2);
  D['omen-night'].classList.toggle('near', h <= -2);
  D['horizon-state'].textContent = h === 0 ? 'Balanced' : h > 0 ? 'Leaning to Dawn  +' + h : 'Leaning to Dusk  −' + (-h);
  const lean = h > 0 ? 'dawn' : h < 0 ? 'dusk' : 'none';
  D['bg-wash'].dataset.lean = lean;
  D.game.dataset.lean = lean;
}

function previewOmen(side, push) {
  if (S.screen !== 'battle' || S.busy) return;
  const delta = (side === 'dawn' ? 1 : -1) * (push || 1);
  const next = S.horizon + delta;
  const m = D['horizon-marker'];
  m.style.setProperty('--f', ((clamp(next, -3, 3) + 3) / 6).toFixed(4));
  m.classList.toggle('is-dawn', next > 0);
  m.classList.toggle('is-dusk', next < 0);
  m.classList.add('previewing');
  D['omen-day'].classList.remove('trigger-preview');
  D['omen-night'].classList.remove('trigger-preview');
  if (next >= DAWN_AT) D['omen-day'].classList.add('trigger-preview');
  else if (next <= NIGHT_AT) D['omen-night'].classList.add('trigger-preview');
}
function resetPreview() {
  if (S && S.screen === 'battle') renderHorizon();
}

function renderStats() {
  const pct = clamp(S.hp / S.maxHp * 100, 0, 100);
  D['player-hp-fill'].style.width = pct + '%';
  D['player-hp-text'].textContent = S.hp + ' / ' + S.maxHp;
  D['player-bar'].setAttribute('aria-valuemax', S.maxHp);
  D['player-bar'].setAttribute('aria-valuenow', S.hp);
  const count = Math.max(3, S.energy);
  let pips = '';
  for (let i = 0; i < count; i++) pips += '<span class="pip ' + (i < S.energy ? 'filled' : 'empty') + (i >= 3 ? ' extra' : '') + '"></span>';
  D['energy'].innerHTML = pips;
  D['energy'].setAttribute('aria-label', S.energy + ' Light');
  const zero = S.block <= 0;
  D['player-block'].classList.toggle('zero', zero);
  D['player-block-text'].textContent = 'Ward ' + S.block;
  D['draw-count'].textContent = S.draw.length;
  D['discard-count'].textContent = S.discard.length;
  D['hand-wrap'].dataset.count = S.hand.length;
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function cardMarkup(id, uid, opt) {
  const o = opt || {};
  const c = CARDS[id];
  const isBtn = !o.reward;
  const short = !o.reward && S.screen === 'battle' && c.cost > S.energy;
  const dis = isBtn && (o.disabled || short);
  const cls = ['card'];
  if (c.rare) cls.push('rare');
  if (short) cls.push('unplayable');
  if (o.dealt) cls.push('dealt');
  const dawnText = effectText(c.dawn), duskText = effectText(c.dusk);
  const dawnPush = tiltPush(c.dawn), duskPush = tiltPush(c.dusk);
  const open = function (side, text) {
    if (!isBtn) return '<div class="half half-' + side + '">';
    return '<button type="button" class="half half-' + side + '" data-side="' + side + '"' + (dis ? ' disabled' : '') +
      ' aria-label="Play ' + side + ' half of ' + c.name + ': ' + stripTags(text) + ' Horizon ' + (side === 'dawn' ? 'plus ' : 'minus ') + (side === 'dawn' ? dawnPush : duskPush) + '.">';
  };
  const close = isBtn ? '</button>' : '</div>';
  const attrs = ' data-id="' + id + '" data-uid="' + (uid || '') + '"' + (isBtn ? ' data-index="' + (o.index == null ? '' : o.index) + '"' : '') + ' style="--i:' + (o.index || 0) + '" title="' + c.flavor + '"';
  return '<div class="' + cls.join(' ') + '"' + attrs + '>' +
    open('dawn', dawnText) +
      '<div class="half-head"><span class="half-label">Dawn</span>' + icon(c.icon) + '</div>' +
      '<div class="half-text">' + dawnText + '</div>' +
      '<span class="tilt-tag">Horizon +' + dawnPush + '</span>' +
    close +
    '<div class="card-band"><span class="cost' + (short ? ' short' : '') + '">' + c.cost + '</span><span class="card-name">' + c.name + '</span>' + (c.rare ? '<span class="rare-dot" aria-hidden="true"></span>' : '') + '</div>' +
    open('dusk', duskText) +
      '<div class="half-head"><span class="half-label">Dusk</span>' + icon(c.icon) + '</div>' +
      '<div class="half-text">' + duskText + '</div>' +
      '<span class="tilt-tag">Horizon −' + duskPush + '</span>' +
    close +
  '</div>';
}

function renderHand(opts) {
  const o = opts || {};
  const busy = S.busy || S.screen !== 'battle';
  let html = '';
  for (let i = 0; i < S.hand.length; i++) {
    const c = S.hand[i];
    html += cardMarkup(c.id, c.uid, { index: i, disabled: busy, dealt: !!o.deal });
  }
  D.hand.innerHTML = html;
  D.hand.setAttribute('aria-busy', busy ? 'true' : 'false');
}

function renderControls() {
  const myTurn = S.screen === 'battle' && !S.busy;
  D['btn-end'].disabled = !myTurn;
  D['btn-end'].innerHTML = myTurn ? 'End Turn <kbd>E</kbd>' : (S.screen === 'battle' ? 'The foe stirs…' : 'End Turn');
  if (D.playerZone) D.playerZone.classList.toggle('locked', S.screen === 'battle' && S.busy);
  D.game.setAttribute('aria-busy', S.busy ? 'true' : 'false');
}

function renderBoons() {
  if (!D['boon-grid']) return;
  let html = '';
  for (let i = 0; i < BOONS.length; i++) {
    const b = BOONS[i];
    html += '<button type="button" class="boon-card" data-boon-index="' + i + '" style="--i:' + i + '" aria-label="Choose ' + b.name + ': ' + b.desc + '">' +
      '<span class="boon-icon">' + icon(b.icon) + '</span>' +
      '<span class="boon-body"><span class="boon-name">' + b.name + '</span>' +
      '<span class="boon-desc">' + b.desc + '</span>' +
      '<span class="boon-flavor">' + (b.flavor || '') + '</span></span>' +
      '<span class="boon-key" aria-hidden="true">' + (i + 1) + '</span>' +
    '</button>';
  }
  D['boon-grid'].innerHTML = html;
}

function renderRewardCards() {
  let html = '';
  for (let i = 0; i < S.rewardChoices.length; i++) {
    const def = CARDS[S.rewardChoices[i]];
    html += '<div class="reward-option" style="--i:' + i + '">' +
      '<button type="button" class="reward-pick" data-reward-index="' + i + '" aria-label="Take ' + def.name + ': ' + stripTags(effectText(def.dawn)) + ' or ' + stripTags(effectText(def.dusk)) + '">' + cardMarkup(S.rewardChoices[i], '', { reward: true }) + '</button>' +
      '<span class="reward-key" aria-hidden="true">' + (i + 1) + '</span>' +
      (def.rare ? '<span class="reward-badge">Rare</span>' : '') +
      '<p class="reward-flavor">' + def.flavor + '</p>' +
    '</div>';
  }
  D['reward-cards'].innerHTML = html;
}

/* ── visual feedback ── */
function floatText(anchor, text, type, dx) {
  if (!anchor || FAST) return;
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'float-text ' + (type || '');
  el.innerHTML = text;
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = (r.top + r.height / 2) + 'px';
  const off = dx == null ? (Math.random() * 34 - 17) : dx;
  el.style.setProperty('--dx', off.toFixed(0) + 'px');
  D['fx-layer'].appendChild(el);
  setTimeout(function () { el.remove(); }, 1150);
}

function pulseClass(el, cls, ms) {
  if (!el || FAST) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(function () { el.classList.remove(cls); }, ms || 430);
}

function flyCard(cardEl, side) {
  if (!cardEl || FAST || !cardEl.animate) return;
  const r = cardEl.getBoundingClientRect();
  const target = side === 'dawn' ? D['enemy-art'] : D['player-block'];
  const tr = target.getBoundingClientRect();
  const clone = cardEl.cloneNode(true);
  clone.classList.remove('dealt');
  clone.classList.add('card-fly');
  clone.removeAttribute('data-index');
  clone.style.width = r.width + 'px'; clone.style.height = r.height + 'px';
  clone.style.left = r.left + 'px'; clone.style.top = r.top + 'px';
  const buttons = clone.querySelectorAll('button'); for (let i = 0; i < buttons.length; i++) buttons[i].disabled = true;
  D['fx-layer'].appendChild(clone);
  const dx = (tr.left + tr.width / 2) - (r.left + r.width / 2) + (side === 'dusk' ? -24 : 0);
  const dy = (tr.top + tr.height / 2) - (r.top + r.height / 2);
  const rot = side === 'dawn' ? 14 : -14;
  const anim = clone.animate([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: 'translate(' + (dx * 0.55) + 'px,' + (dy * 0.55 - 22) + 'px) rotate(' + (rot * 0.4) + 'deg) scale(.9)', opacity: 1, offset: 0.55 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg) scale(.26)', opacity: 0 }
  ], { duration: 330, easing: 'cubic-bezier(.25,.6,.3,1)' });
  anim.onfinish = function () { clone.remove(); };
  setTimeout(function () { clone.remove(); }, 650);
}

function showToast(text, ms) {
  D.toast.textContent = text;
  D.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { D.toast.classList.remove('show'); }, ms || 2400);
}

function showOmenBanner(kind) {
  const b = D['omen-banner'];
  b.classList.remove('daybreak', 'nightfall', 'show');
  void b.offsetWidth;
  if (kind === 'daybreak') {
    b.classList.add('daybreak');
    D['omen-title'].textContent = 'Daybreak';
    D['omen-sub'].textContent = 'Deal 7 damage · Gain 5 Ward';
  } else {
    b.classList.add('nightfall');
    D['omen-title'].textContent = 'Nightfall';
    D['omen-sub'].textContent = 'Apply 2 Weak · Draw 2';
  }
  b.classList.add('show');
}
function hideOmenBanner() { D['omen-banner'].classList.remove('show'); }
