/* ───────────────── HALF-LIGHT · Codex, achievements & archive ───────────────── */
'use strict';

(function () {
  const STORE_CODEX = 'halfLightCodex';
  const STORE_ACH = 'halfLightAchievements';
  const STORE_STATS = 'halfLightStats';

  const ACHIEVEMENTS = [
    { id: 'first-dawn', name: 'First Dawn', desc: 'Win a run.', icon: 'halo' },
    { id: 'nightmare-king', name: 'No Light Spared', desc: 'Win a Nightmare run.', icon: 'eclipse' },
    { id: 'daily-devotee', name: 'Same Sky, Every Day', desc: 'Win a Daily Run.', icon: 'well' },
    { id: 'unbroken', name: 'Unbroken', desc: 'Win a run with 20 or more Resolve left.', icon: 'veil' },
    { id: 'swift-sky', name: 'Swift Sky', desc: 'Win a run in 12 turns or fewer.', icon: 'pendulum' },
    { id: 'daybreaker', name: 'Daybreaker', desc: 'Trigger 3 Daybreaks in one run.', icon: 'lance' },
    { id: 'nightfall', name: 'Nightfall', desc: 'Trigger 3 Nightfalls in one run.', icon: 'well' },
    { id: 'prolific', name: 'Many Hands', desc: 'Play 20 cards in one run.', icon: 'thread' },
    { id: 'all-foes', name: 'Four for Four', desc: 'Defeat all four foes in one run.', icon: 'cinder' },
    { id: 'collector', name: 'Thread Collector', desc: 'Add 3 cards to your deck in one run.', icon: 'bloom' },
    { id: 'both-hands', name: 'Both Hands', desc: 'Play a Dawn half and a Dusk half in the same run.', icon: 'eclipse' },
    { id: 'echo-chamber', name: 'Echo Chamber', desc: 'Win a run with the Echo boon.', icon: 'halo' },
    { id: 'thorn-survivor', name: 'Still Standing', desc: 'Win a run with the Thornwake boon.', icon: 'drop' },
    { id: 'scholar', name: 'Scholar of the Sky', desc: 'Discover 10 different cards in the Codex.', icon: 'spark' },
    { id: 'bestiary', name: 'Bestiary', desc: 'See all 4 foes.', icon: 'veil' }
  ];

  const TABS = [
    { id: 'cards', label: 'Cards' },
    { id: 'foes', label: 'Foes' },
    { id: 'boons', label: 'Boons' },
    { id: 'achievements', label: 'Achievements' }
  ];

  let codex = normalizeCodex(readJSON(STORE_CODEX, null));
  let achData = normalizeAch(readJSON(STORE_ACH, null));
  let stats = normalizeStats(readJSON(STORE_STATS, null));
  let run = freshRun();
  let open = false;
  let activeTab = 'cards';
  let modal = null;
  let lastFocus = null;
  let toastQueue = [];
  let toastTimer = null;
  let ensureScheduled = false;

  /* ── storage ── */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const v = JSON.parse(raw);
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function normalizeCodex(v) {
    const out = { cards: {}, foes: {}, boons: {} };
    if (v && typeof v === 'object') {
      ['cards', 'foes', 'boons'].forEach(function (k) {
        if (v[k] && typeof v[k] === 'object') {
          Object.keys(v[k]).forEach(function (id) { if (v[k][id]) out[k][id] = true; });
        }
      });
    }
    return out;
  }
  function normalizeAch(v) {
    const out = { unlocked: {} };
    if (v && typeof v === 'object' && v.unlocked && typeof v.unlocked === 'object') {
      Object.keys(v.unlocked).forEach(function (id) { if (v.unlocked[id]) out.unlocked[id] = v.unlocked[id]; });
    }
    return out;
  }
  function normalizeStats(v) {
    const out = { runs: 0, wins: 0, losses: 0, cardsPlayed: 0, daybreaks: 0, nightfalls: 0, omens: 0, foesFelled: 0, bestTurns: null, dailyRuns: 0 };
    if (v && typeof v === 'object') {
      Object.keys(out).forEach(function (k) {
        if (k === 'bestTurns') {
          if (typeof v[k] === 'number' && isFinite(v[k]) && v[k] > 0) out[k] = v[k];
        } else if (typeof v[k] === 'number' && isFinite(v[k])) {
          out[k] = v[k];
        }
      });
    }
    return out;
  }
  function freshRun() {
    return { active: false, mode: null, boon: null, daybreaks: 0, nightfalls: 0, cardsPlayed: 0, cardAdded: 0, foesFelled: 0, sides: { dawn: false, dusk: false } };
  }

  /* ── safe access to Core / Expansion globals ── */
  function getCards() {
    try { if (typeof CARDS !== 'undefined' && CARDS) return CARDS; } catch (e) {}
    try { if (window.__halfLight && window.__halfLight.CARDS) return window.__halfLight.CARDS; } catch (e) {}
    return {};
  }
  function getEnemies() {
    try { if (typeof ENEMIES !== 'undefined' && Array.isArray(ENEMIES)) return ENEMIES; } catch (e) {}
    try { if (window.__halfLight && Array.isArray(window.__halfLight.ENEMIES)) return window.__halfLight.ENEMIES; } catch (e) {}
    return [];
  }
  function getBoons() {
    try { if (typeof BOONS !== 'undefined' && Array.isArray(BOONS)) return BOONS; } catch (e) {}
    try { if (window.__halfLight && Array.isArray(window.__halfLight.BOONS)) return window.__halfLight.BOONS; } catch (e) {}
    try { if (window.HL_EXPANSION && Array.isArray(window.HL_EXPANSION.boons)) return window.HL_EXPANSION.boons; } catch (e) {}
    return [];
  }
  function getIcon(name) {
    try { if (typeof icon === 'function') return icon(name || 'spark'); } catch (e) {}
    return '';
  }
  function getMini(name) {
    try { if (typeof miniIcon === 'function') return miniIcon(name || 'sun'); } catch (e) {}
    return '';
  }
  function getArt(id) {
    try { if (typeof ART !== 'undefined' && ART && ART[id]) return ART[id]; } catch (e) {}
    return '';
  }
  function playUi() {
    try { if (typeof Sound !== 'undefined' && Sound && typeof Sound.play === 'function') Sound.play('ui'); } catch (e) {}
  }

  /* ── text helpers ── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fxText(fx) {
    if (!fx) return 'No effect.';
    const p = [];
    if (fx.dmg) p.push('Deal ' + fx.dmg + ' damage' + (fx.hits && fx.hits > 1 ? ' ' + fx.hits + ' times' : ''));
    if (fx.block) p.push('Gain ' + fx.block + ' Ward');
    if (fx.draw) p.push('Draw ' + fx.draw);
    if (fx.weak) p.push('Apply ' + fx.weak + ' Weak');
    if (fx.energy) p.push('Gain ' + fx.energy + ' Light');
    if (fx.heal) p.push('Heal ' + fx.heal + ' Resolve');
    if (fx.selfDmg) p.push('Lose ' + fx.selfDmg + ' Resolve');
    if (fx.hush) p.push('Hush the Horizon');
    if (fx.dawnDamageBonus) p.push('Dawn halves deal +' + fx.dawnDamageBonus + ' this turn');
    if (fx.duskWeakBonus) p.push('Dusk halves apply +' + fx.duskWeakBonus + ' Weak this turn');
    if (fx.echo) p.push('Echo the next card');
    if (fx.purge) p.push('Purge after play');
    return p.length ? p.join('. ') + '.' : 'Shift the Horizon.';
  }
  function tiltLabel(fx, sign) {
    const push = (fx && fx.push ? fx.push : 1) * (fx && fx.doubleTilt ? 2 : 1);
    return 'Horizon ' + (sign > 0 ? '+' : '−') + push;
  }
  function intentText(it) {
    if (!it) return '—';
    const p = [];
    if (it.dmg) p.push(it.dmg + (it.hits && it.hits > 1 ? ' × ' + it.hits : '') + ' dmg');
    if (it.block) p.push(it.block + ' Ward');
    if (it.hush) p.push('Hush');
    if (it.tilt) p.push('Tilt ' + (it.tilt > 0 ? '+' : '−') + Math.abs(it.tilt));
    return p.length ? p.join(' · ') : '—';
  }

  /* ── seen tracking ── */
  function isKnown(kind, id) {
    if (kind === 'cards') {
      const c = getCards(); const keys = Object.keys(c);
      return !keys.length || !!c[id];
    }
    if (kind === 'foes') {
      const e = getEnemies();
      return !e.length || e.some(function (x) { return x && x.id === id; });
    }
    if (kind === 'boons') {
      const b = getBoons();
      return !b.length || b.some(function (x) { return x && x.id === id; });
    }
    return true;
  }
  function markSeen(kind, id) {
    if (!id) return false;
    if (!codex[kind]) codex[kind] = {};
    if (codex[kind][id]) return false;
    if (!isKnown(kind, id)) return false;
    codex[kind][id] = true;
    writeJSON(STORE_CODEX, codex);
    return true;
  }
  function seenCount(kind) {
    const m = codex[kind] || {};
    return Object.keys(m).filter(function (k) { return !!m[k]; }).length;
  }
  function totalCards() { return Object.keys(getCards()).length; }
  function totalFoes() { return getEnemies().length; }
  function totalBoons() { return getBoons().length; }
  function unlockedCount() {
    return ACHIEVEMENTS.filter(function (a) { return !!achData.unlocked[a.id]; }).length;
  }

  /* ── achievements ── */
  function unlock(id) {
    if (!id || achData.unlocked[id]) return false;
    let def = null;
    for (let i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) { def = ACHIEVEMENTS[i]; break; }
    if (!def) return false;
    achData.unlocked[id] = Date.now();
    writeJSON(STORE_ACH, achData);
    queueToast('Achievement — ' + def.name);
    if (open) refresh();
    return true;
  }
  function queueToast(msg) {
    toastQueue.push(msg);
    pumpToasts();
  }
  function pumpToasts() {
    if (toastTimer || !toastQueue.length) return;
    const msg = toastQueue.shift();
    try { if (typeof showToast === 'function') showToast(msg, 2600); } catch (e) {}
    toastTimer = setTimeout(function () { toastTimer = null; pumpToasts(); }, 2900);
  }
  function checkScholar() {
    if (seenCount('cards') >= 10) unlock('scholar');
  }
  function checkBestiary() {
    if (seenCount('foes') >= 4) unlock('bestiary');
  }

  /* ── game events ── */
  function onGameEvent(ev) {
    try {
      const d = ev && ev.detail;
      if (!d || !d.type) return;
      switch (d.type) {
        case 'run-start': {
          run = freshRun();
          run.active = true;
          run.mode = d.mode || 'voyage';
          run.boon = d.boon || null;
          if (d.boon) markSeen('boons', d.boon);
          stats.runs += 1;
          if (run.mode === 'daily') stats.dailyRuns += 1;
          writeJSON(STORE_STATS, stats);
          break;
        }
        case 'boon-chosen': {
          if (d.id) { markSeen('boons', d.id); run.boon = d.id; }
          break;
        }
        case 'foe-seen': {
          if (d.id) { markSeen('foes', d.id); checkBestiary(); }
          break;
        }
        case 'card-played': {
          if (d.id) markSeen('cards', d.id);
          stats.cardsPlayed += 1;
          run.cardsPlayed += 1;
          if (d.side === 'dawn') run.sides.dawn = true;
          else if (d.side === 'dusk') run.sides.dusk = true;
          writeJSON(STORE_STATS, stats);
          if (run.cardsPlayed >= 20) unlock('prolific');
          if (run.sides.dawn && run.sides.dusk) unlock('both-hands');
          checkScholar();
          break;
        }
        case 'card-added': {
          if (d.id) markSeen('cards', d.id);
          run.cardAdded += 1;
          if (run.cardAdded >= 3) unlock('collector');
          checkScholar();
          break;
        }
        case 'omen': {
          stats.omens += 1;
          if (d.kind === 'daybreak') {
            stats.daybreaks += 1;
            run.daybreaks += 1;
            if (run.daybreaks >= 3) unlock('daybreaker');
          } else if (d.kind === 'nightfall') {
            stats.nightfalls += 1;
            run.nightfalls += 1;
            if (run.nightfalls >= 3) unlock('nightfall');
          }
          writeJSON(STORE_STATS, stats);
          break;
        }
        case 'foe-felled': {
          if (d.id) markSeen('foes', d.id);
          stats.foesFelled += 1;
          run.foesFelled += 1;
          writeJSON(STORE_STATS, stats);
          checkBestiary();
          if (run.foesFelled >= 4) unlock('all-foes');
          break;
        }
        case 'run-end': {
          const won = !!d.won;
          const mode = d.mode || run.mode || 'voyage';
          const boon = d.boon || run.boon || null;
          const turns = typeof d.turns === 'number' ? d.turns : 0;
          const hp = typeof d.hp === 'number' ? d.hp : 0;
          const daybreaks = typeof d.daybreaks === 'number' ? d.daybreaks : run.daybreaks;
          const nightfalls = typeof d.nightfalls === 'number' ? d.nightfalls : run.nightfalls;
          const cardsPlayed = typeof d.cardsPlayed === 'number' ? d.cardsPlayed : run.cardsPlayed;
          const foesFelled = Array.isArray(d.foesFelled) ? d.foesFelled : [];
          if (won) stats.wins += 1; else stats.losses += 1;
          if (won && turns > 0 && (stats.bestTurns == null || turns < stats.bestTurns)) stats.bestTurns = turns;
          writeJSON(STORE_STATS, stats);
          if (boon) markSeen('boons', boon);
          foesFelled.forEach(function (id) { if (id) markSeen('foes', id); });
          checkBestiary();
          checkScholar();
          if (run.cardAdded >= 3) unlock('collector');
          if (run.sides.dawn && run.sides.dusk) unlock('both-hands');
          if (won) {
            unlock('first-dawn');
            if (mode === 'nightmare') unlock('nightmare-king');
            if (mode === 'daily') unlock('daily-devotee');
            if (hp >= 20) unlock('unbroken');
            if (turns > 0 && turns <= 12) unlock('swift-sky');
            if (boon === 'echo') unlock('echo-chamber');
            if (boon === 'thorn') unlock('thorn-survivor');
            if (foesFelled.length >= 4 || run.foesFelled >= 4) unlock('all-foes');
            if (daybreaks >= 3) unlock('daybreaker');
            if (nightfalls >= 3) unlock('nightfall');
            if (cardsPlayed >= 20) unlock('prolific');
          }
          run = freshRun();
          break;
        }
        default: break;
      }
      if (open) refresh();
    } catch (e) {}
  }

  /* ── markup ── */
  function emptyHtml(msg) {
    return '<div class="codex-empty"><p>' + esc(msg) + '</p></div>';
  }
  function lockedCardHtml() {
    return '<div class="codex-half codex-dawn codex-locked-half">' +
        '<div class="codex-half-head"><span>Dawn</span></div>' +
        '<p class="codex-half-text">???</p>' +
      '</div>' +
      '<div class="codex-band"><span class="codex-name">???</span></div>' +
      '<div class="codex-half codex-dusk codex-locked-half">' +
        '<div class="codex-half-head"><span>Dusk</span></div>' +
        '<p class="codex-half-text">???</p>' +
      '</div>' +
      '<p class="codex-flavor">Undiscovered card</p>';
  }
  function cardHtml(id, def, seen) {
    if (!seen) return '<article class="codex-card is-locked" data-codex-card="' + esc(id) + '">' + lockedCardHtml() + '</article>';
    const dawn = def.dawn || {};
    const dusk = def.dusk || {};
    return '<article class="codex-card' + (def.rare ? ' is-rare' : '') + '" data-codex-card="' + esc(id) + '">' +
      '<div class="codex-half codex-dawn">' +
        '<div class="codex-half-head"><span>Dawn</span>' + getIcon(def.icon) + '</div>' +
        '<p class="codex-half-text">' + esc(fxText(dawn)) + '</p>' +
        '<span class="codex-tilt">' + esc(tiltLabel(dawn, 1)) + '</span>' +
      '</div>' +
      '<div class="codex-band">' +
        '<span class="codex-cost">' + esc(def.cost) + '</span>' +
        '<span class="codex-name">' + esc(def.name || id) + '</span>' +
        (def.rare ? '<span class="codex-rare-dot" aria-hidden="true"></span>' : '') +
      '</div>' +
      '<div class="codex-half codex-dusk">' +
        '<div class="codex-half-head"><span>Dusk</span>' + getIcon(def.icon) + '</div>' +
        '<p class="codex-half-text">' + esc(fxText(dusk)) + '</p>' +
        '<span class="codex-tilt">' + esc(tiltLabel(dusk, -1)) + '</span>' +
      '</div>' +
      '<p class="codex-flavor">' + esc(def.flavor || '') + '</p>' +
    '</article>';
  }
  function foeHtml(e, seen) {
    if (!seen) {
      return '<article class="codex-foe is-locked" data-codex-foe="' + esc(e.id) + '">' +
        '<div class="codex-foe-art codex-locked-art"><span>?</span></div>' +
        '<div class="codex-foe-info">' +
          '<p class="codex-foe-numeral">Foe ' + esc(e.numeral || '?') + '</p>' +
          '<h3>???</h3>' +
          '<p class="codex-foe-epithet">Undiscovered foe</p>' +
        '</div>' +
      '</article>';
    }
    const art = getArt(e.id);
    const pattern = Array.isArray(e.pattern) ? e.pattern : [];
    let patHtml = '';
    if (pattern.length) {
      patHtml = '<ol class="codex-pattern">' + pattern.map(function (it) {
        return '<li><span class="codex-intent-name">' + esc(it.name || '—') + '</span><span class="codex-intent-detail">' + esc(intentText(it)) + '</span></li>';
      }).join('') + '</ol>';
    }
    return '<article class="codex-foe" data-codex-foe="' + esc(e.id) + '">' +
      '<div class="codex-foe-art">' + (art || '<span class="codex-art-fallback">' + esc(String(e.name || '?').charAt(0)) + '</span>') + '</div>' +
      '<div class="codex-foe-info">' +
        '<p class="codex-foe-numeral">Foe ' + esc(e.numeral || '?') + '</p>' +
        '<h3>' + esc(e.name || '???') + '</h3>' +
        '<p class="codex-foe-epithet">' + esc(e.epithet || '') + '</p>' +
        '<p class="codex-foe-hp">' + getMini('heart') + ' ' + esc(e.hp) + ' Resolve</p>' +
        patHtml +
      '</div>' +
    '</article>';
  }
  function boonHtml(b, seen) {
    if (!seen) {
      return '<article class="codex-boon is-locked" data-codex-boon="' + esc(b.id) + '">' +
        '<div class="codex-boon-icon" aria-hidden="true">?</div>' +
        '<div class="codex-boon-copy"><h3>???</h3><p class="codex-boon-desc">Undiscovered boon</p></div>' +
      '</article>';
    }
    return '<article class="codex-boon" data-codex-boon="' + esc(b.id) + '">' +
      '<div class="codex-boon-icon" aria-hidden="true">' + getIcon(b.icon || 'spark') + '</div>' +
      '<div class="codex-boon-copy">' +
        '<h3>' + esc(b.name || b.id) + '</h3>' +
        '<p class="codex-boon-desc">' + esc(b.desc || '') + '</p>' +
        (b.flavor ? '<p class="codex-boon-flavor">' + esc(b.flavor) + '</p>' : '') +
      '</div>' +
    '</article>';
  }
  function achHtml(a) {
    const unlocked = !!achData.unlocked[a.id];
    let dateStr = '';
    if (unlocked) {
      const when = new Date(achData.unlocked[a.id]);
      if (!isNaN(when.getTime())) {
        try { dateStr = when.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) {}
      }
    }
    return '<article class="codex-ach' + (unlocked ? ' is-unlocked' : '') + '" data-codex-ach="' + esc(a.id) + '">' +
      '<div class="codex-ach-medal" aria-hidden="true">' + getIcon(a.icon) + '</div>' +
      '<div class="codex-ach-copy">' +
        '<h3>' + esc(a.name) + '</h3>' +
        '<p>' + esc(a.desc) + '</p>' +
        '<span class="codex-ach-state">' + (unlocked ? 'Unlocked' + (dateStr ? ' · ' + esc(dateStr) : '') : 'Locked') + '</span>' +
      '</div>' +
    '</article>';
  }

  function cardsHtml() {
    const cards = getCards();
    const ids = Object.keys(cards);
    if (!ids.length) return emptyHtml('The cards are still hidden in the dark.');
    ids.sort(function (a, b) {
      const ca = cards[a] || {}, cb = cards[b] || {};
      return (ca.cost || 0) - (cb.cost || 0) || String(ca.name || a).localeCompare(String(cb.name || b));
    });
    let html = '<div class="codex-grid codex-card-grid">';
    ids.forEach(function (id) { html += cardHtml(id, cards[id], !!codex.cards[id]); });
    html += '</div>';
    return html;
  }
  function foesHtml() {
    const enemies = getEnemies();
    if (!enemies.length) return emptyHtml('No foes are recorded yet.');
    let html = '<div class="codex-grid codex-foe-grid">';
    enemies.forEach(function (e) { if (e && e.id) html += foeHtml(e, !!codex.foes[e.id]); });
    html += '</div>';
    return html;
  }
  function boonsHtml() {
    const boons = getBoons();
    if (!boons.length) return emptyHtml('No boons are recorded yet.');
    let html = '<div class="codex-grid codex-boon-grid">';
    boons.forEach(function (b) { if (b && b.id) html += boonHtml(b, !!codex.boons[b.id]); });
    html += '</div>';
    return html;
  }
  function achievementsHtml() {
    let html = '<div class="codex-grid codex-ach-grid">';
    ACHIEVEMENTS.forEach(function (a) { html += achHtml(a); });
    html += '</div>';
    return html;
  }
  function tabCount(id) {
    if (id === 'cards') return seenCount('cards') + '/' + totalCards();
    if (id === 'foes') return seenCount('foes') + '/' + totalFoes();
    if (id === 'boons') return seenCount('boons') + '/' + totalBoons();
    return unlockedCount() + '/' + ACHIEVEMENTS.length;
  }
  function tabsHtml() {
    return TABS.map(function (t) {
      const active = t.id === activeTab;
      return '<button type="button" id="codex-tab-' + t.id + '" class="codex-tab' + (active ? ' is-active' : '') + '" data-codex-tab="' + t.id + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" aria-controls="codex-body">' +
        esc(t.label) + ' <b>' + esc(tabCount(t.id)) + '</b></button>';
    }).join('');
  }
  function bodyHtml() {
    if (activeTab === 'foes') return foesHtml();
    if (activeTab === 'boons') return boonsHtml();
    if (activeTab === 'achievements') return achievementsHtml();
    return cardsHtml();
  }

  /* ── modal ── */
  function buildModal() {
    if (modal) return modal;
    modal = document.createElement('section');
    modal.id = 'codex-modal';
    modal.className = 'overlay codex-overlay is-hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'codex-title');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="overlay-panel codex-panel">' +
        '<button type="button" class="icon-btn codex-close" aria-label="Close codex">×</button>' +
        '<div class="codex-head">' +
          '<p class="eyebrow">The keeper\'s archive</p>' +
          '<h2 id="codex-title">Codex</h2>' +
          '<p class="codex-sub">Every card you have played, every foe you have faced, every boon you have carried. The sky keeps a ledger.</p>' +
        '</div>' +
        '<div class="codex-tabs" role="tablist" aria-label="Codex sections"></div>' +
        '<div class="codex-body" id="codex-body" role="tabpanel"></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      try {
        if (e.target === modal) { closeCodex(); return; }
        const tab = e.target && e.target.closest ? e.target.closest('[data-codex-tab]') : null;
        if (tab) { setTab(tab.getAttribute('data-codex-tab')); return; }
        if (e.target && e.target.closest && e.target.closest('.codex-close')) closeCodex();
      } catch (err) {}
    });
    return modal;
  }
  function ensureDom() {
    if (!modal) buildModal();
    return modal;
  }
  function refresh(resetScroll) {
    if (!open || !modal) return;
    const tabsEl = modal.querySelector('.codex-tabs');
    const bodyEl = modal.querySelector('.codex-body');
    if (!tabsEl || !bodyEl) return;
    const focused = document.activeElement;
    const focusedTab = focused && focused.getAttribute ? focused.getAttribute('data-codex-tab') : null;
    tabsEl.innerHTML = tabsHtml();
    const prevScroll = bodyEl.scrollTop;
    bodyEl.innerHTML = bodyHtml();
    bodyEl.scrollTop = resetScroll ? 0 : prevScroll;
    bodyEl.setAttribute('aria-labelledby', 'codex-tab-' + activeTab);
    if (focusedTab) {
      const nextFocus = tabsEl.querySelector('[data-codex-tab="' + focusedTab + '"]');
      if (nextFocus && nextFocus.focus) nextFocus.focus({ preventScroll: true });
    }
  }
  function setTab(id) {
    if (!id || id === activeTab) return;
    activeTab = id;
    refresh(true);
    const btn = modal.querySelector('.codex-tab.is-active');
    if (btn && btn.focus) btn.focus({ preventScroll: true });
    playUi();
  }
  function openCodex() {
    ensureDom();
    ensureButtons();
    if (open) return;
    lastFocus = document.activeElement;
    open = true;
    modal.classList.remove('is-hidden');
    modal.setAttribute('aria-hidden', 'false');
    refresh(true);
    playUi();
    const closeBtn = modal.querySelector('.codex-close');
    if (closeBtn && closeBtn.focus) closeBtn.focus({ preventScroll: true });
  }
  function closeCodex() {
    if (!open || !modal) return;
    open = false;
    modal.classList.add('is-hidden');
    modal.setAttribute('aria-hidden', 'true');
    playUi();
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }

  /* ── buttons injected into title + end screens ── */
  function makeCodexButton(id) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'btn btn-ghost codex-open-btn';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v12.6c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.7v12.6M7 9.2c1.2-.2 2.3 0 3.3.5M7 12.2c1.2-.2 2.3 0 3.3.5M13.7 9.7c1-.5 2.1-.7 3.3-.5M13.7 12.7c1-.5 2.1-.7 3.3-.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>Codex';
    b.addEventListener('click', function (e) { e.preventDefault(); openCodex(); });
    return b;
  }
  function ensureButtons() {
    try {
      const titleActions = document.getElementById('title-actions') || document.querySelector('.title-actions');
      if (titleActions && !document.getElementById('btn-codex')) titleActions.appendChild(makeCodexButton('btn-codex'));
      const endActions = document.getElementById('end-actions') || document.querySelector('.end-actions');
      if (endActions && !document.getElementById('btn-codex-end')) endActions.appendChild(makeCodexButton('btn-codex-end'));
    } catch (e) {}
  }
  function scheduleEnsure() {
    if (ensureScheduled) return;
    ensureScheduled = true;
    setTimeout(function () { ensureScheduled = false; ensureButtons(); }, 60);
  }
  function observeContainers() {
    if (!window.MutationObserver) return;
    ['title-screen', 'end-screen'].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      try { new MutationObserver(scheduleEnsure).observe(el, { childList: true, subtree: true }); } catch (e) {}
    });
  }

  /* ── keyboard ── */
  function trapFocus(e) {
    if (!modal) return;
    const panel = modal.querySelector('.codex-panel');
    if (!panel) return;
    const nodes = panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const list = [];
    for (let i = 0; i < nodes.length; i++) {
      if (!nodes[i].disabled && nodes[i].offsetParent !== null) list.push(nodes[i]);
    }
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !panel.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !panel.contains(active)) {
      e.preventDefault(); first.focus();
    }
  }
  function onKeyDown(e) {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCodex();
      return;
    }
    if (e.key === 'Tab') { trapFocus(e); return; }
    if (/^[1-8]$/.test(e.key) || e.code === 'KeyE') {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Enter') {
      const t = e.target;
      const isBtn = t && t.closest && t.closest('button, a, [role="tab"]');
      if (!isBtn) e.stopPropagation();
    }
  }

  /* ── boot ── */
  document.addEventListener('half-light:event', onGameEvent);
  window.addEventListener('keydown', onKeyDown, true);

  function init() {
    ensureDom();
    ensureButtons();
    observeContainers();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.HalfLightCodex = {
    open: openCodex,
    close: closeCodex,
    isOpen: function () { return open; },
    refresh: function () { ensureButtons(); if (open) refresh(); },
    achievements: ACHIEVEMENTS
  };
})();
