/* ───────────────── HALF-LIGHT · cards & foes ───────────────── */
'use strict';

const MAX_HP = 40;
const BASE_ENERGY = 3;
const ENERGY_CAP = 9;
const HAND_SIZE = 5;
const HAND_LIMIT = 8;
const HEAL_BETWEEN = 10;
const NIGHTMARE_HEAL = 5;
const NIGHTMARE_HP_MULT = 1.25;
const NIGHTMARE_DMG_MULT = 1.25;
const WEAK_CAP = 3;
const DAWN_AT = 3;
const NIGHT_AT = -3;
const OMEN_DAY = { dmg: 7, block: 5 };
const OMEN_NIGHT = { weak: 2, draw: 2 };

const CARDS = {
  ember: {
    name: 'Ember', cost: 1, icon: 'flame',
    flavor: 'A coal that remembers the sun.',
    dawn: { dmg: 5 },
    dusk: { block: 5 }
  },
  thread: {
    name: 'Thread', cost: 1, icon: 'thread',
    flavor: 'Pull one strand, and the sky unravels.',
    dawn: { draw: 2 },
    dusk: { dmg: 4 }
  },
  shade: {
    name: 'Shade', cost: 1, icon: 'veil',
    flavor: 'The dark is only a door left ajar.',
    dawn: { block: 4 },
    dusk: { weak: 1 }
  },
  spark: {
    name: 'Spark', cost: 0, icon: 'spark',
    flavor: 'Small enough to hold. Bright enough to begin.',
    dawn: { dmg: 3 },
    dusk: { block: 3 }
  },
  sunlance: {
    name: 'Sunlance', cost: 2, icon: 'lance', rare: true,
    flavor: 'A single, certain line of morning.',
    dawn: { dmg: 14 },
    dusk: { dmg: 6, block: 6 }
  },
  moonwell: {
    name: 'Moonwell', cost: 1, icon: 'well',
    flavor: 'Drink from the dark and you will see more.',
    dawn: { block: 6, draw: 1 },
    dusk: { energy: 1, draw: 2 }
  },
  halo: {
    name: 'Halo', cost: 1, icon: 'halo',
    flavor: 'Even a borrowed light can hold a line.',
    dawn: { block: 8 },
    dusk: { dmg: 6, weak: 1 }
  },
  cinder: {
    name: 'Cinder', cost: 2, icon: 'cinder',
    flavor: 'What burned once can still bite.',
    dawn: { dmg: 8, weak: 2 },
    dusk: { block: 11 }
  },
  eclipse: {
    name: 'Eclipse', cost: 2, icon: 'eclipse', rare: true,
    flavor: 'When the two lights agree, the world goes quiet.',
    dawn: { dmg: 12, block: 3 },
    dusk: { energy: 1, draw: 3 }
  },
  pendulum: {
    name: 'Pendulum', cost: 1, icon: 'pendulum', rare: true,
    flavor: 'One sure swing. No half measures.',
    dawn: { dmg: 4, push: 2 },
    dusk: { block: 4, push: 2 }
  },
  tithe: {
    name: 'Tithe', cost: 0, icon: 'drop',
    flavor: 'The forest always takes its share.',
    dawn: { dmg: 7, selfDmg: 2 },
    dusk: { energy: 1, draw: 1, selfDmg: 2 }
  },
  bloom: {
    name: 'Bloom', cost: 1, icon: 'bloom',
    flavor: 'A small truce between thorn and petal.',
    dawn: { block: 3, dmg: 5 },
    dusk: { weak: 1, draw: 1 }
  },

  /* ── Overkill Edition cards (Expansion may override names, flavor and icons) ── */
  aurora: {
    name: 'Aurora', cost: 1, icon: 'aurora',
    flavor: 'The sky tries on a colour it has never worn before.',
    dawn: { dmg: 5, push: 1 },
    dusk: { block: 5, push: 1 }
  },
  prism: {
    name: 'Prism', cost: 1, icon: 'prism',
    flavor: 'One beam enters. A dozen answers leave.',
    dawn: { dmg: 4, draw: 1 },
    dusk: { weak: 1, draw: 1 }
  },
  meridian: {
    name: 'Meridian', cost: 2, icon: 'meridian', rare: true,
    flavor: 'The exact line where morning and evening agree to meet.',
    dawn: { dmg: 12, push: 2 },
    dusk: { block: 12, push: 2 }
  },
  penumbra: {
    name: 'Penumbra', cost: 1, icon: 'penumbra',
    flavor: 'The soft edge of a shadow is still an edge.',
    dawn: { block: 6, weak: 1 },
    dusk: { dmg: 6, hush: true }
  },
  zenith: {
    name: 'Zenith', cost: 2, icon: 'zenith', rare: true,
    flavor: 'For one breath, the whole sky is directly overhead.',
    dawn: { dmg: 9, energy: 1 },
    dusk: { block: 9, heal: 3 }
  },
  umbra: {
    name: 'Umbra', cost: 0, icon: 'umbra', rare: true,
    flavor: 'A borrowed dark. Spend it once and it is gone.',
    dawn: { dmg: 3, push: 1, purge: true },
    dusk: { weak: 1, push: 1, purge: true }
  }
};

const STARTER_DECK = ['ember', 'ember', 'thread', 'thread', 'shade', 'shade', 'spark', 'spark'];
const REWARD_RARES = ['sunlance', 'eclipse', 'pendulum', 'meridian', 'zenith', 'umbra'];
const REWARD_COMMONS = ['moonwell', 'halo', 'cinder', 'tithe', 'bloom', 'aurora', 'prism', 'penumbra'];

/* Fallback boon metadata. Expansion owns the final names, icons, text and flavor. */
const BOONS = [
  { id: 'sunstone', name: 'Sunstone', icon: 'spark', desc: 'Dawn halves deal +2 damage.', flavor: 'A warm stone that remembers noon.' },
  { id: 'moonwell', name: 'Moonwell', icon: 'well', desc: 'Dusk halves grant +2 Ward.', flavor: 'The dark gives back a little of what it takes.' },
  { id: 'twinflame', name: 'Twinflame', icon: 'flame', desc: 'Start each battle with 1 extra Light on turn 1.', flavor: 'Two sparks, one breath.' },
  { id: 'horizon', name: 'Horizon Walker', icon: 'pendulum', desc: 'Start each battle with Horizon at +1 (toward Daybreak).', flavor: 'You always wake a step closer to morning.' },
  { id: 'emberheart', name: 'Emberheart', icon: 'cinder', desc: 'Max HP +8 and heal 8 when the boon is chosen.', flavor: 'A second hearth behind your ribs.' },
  { id: 'lantern', name: 'Lantern', icon: 'halo', desc: 'Draw 1 extra card at the start of each turn.', flavor: 'A small light that refuses to go out.' },
  { id: 'thorn', name: 'Thornwake', icon: 'bloom', desc: 'The first time each battle you would drop to 0 HP or below, survive at 1 HP.', flavor: 'The briar keeps its promise.' },
  { id: 'echo', name: 'Echo', icon: 'eclipse', desc: 'The first card you play each turn is echoed (played twice).', flavor: 'The sky repeats your first word.' }
];

const FALLBACK_GLASSWRIGHT = {
  id: 'glasswright', numeral: 'III', name: 'The Glasswright', short: 'Glasswright', hp: 68,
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
};

const ENEMIES = [
  {
    id: 'mire', numeral: 'I', name: 'The Mire', short: 'Mire', hp: 38,
    epithet: 'A hunger that learned to wait',
    intro: 'The bog exhales. Something in it is smiling.',
    fallLine: 'The Mire sinks back into the dark.',
    pattern: [
      { name: 'Grasp', dmg: 8 },
      { name: 'Undertow', tilt: -1 },
      { name: 'Silt Slam', dmg: 10, block: 6 },
      { name: 'Devour', dmg: 14 }
    ]
  },
  {
    id: 'choir', numeral: 'II', name: 'The Choir', short: 'Choir', hp: 58,
    epithet: 'A thousand wings with one hunger',
    intro: 'A thousand wings turn toward you at once.',
    fallLine: 'The Choir scatters into quiet dust.',
    pattern: [
      { name: 'Wingbeat', dmg: 5, hits: 2 },
      { name: 'Hush', hush: true, block: 10 },
      { name: 'Descant', dmg: 13, tilt: 1 },
      { name: 'Wingbeat', dmg: 6, hits: 2 },
      { name: 'Silence', hush: true, block: 12 },
      { name: 'Requiem', dmg: 18 }
    ]
  },
  {
    id: 'king', numeral: 'IV', name: 'The Hollow King', short: 'King', hp: 100,
    epithet: 'The crown remembers every dawn it stole',
    intro: 'The crown remembers every dawn it stole.',
    fallLine: 'The Hollow King kneels, and the crown turns to ash.',
    pattern: [
      { name: 'Crown of Ash', dmg: 16 },
      { name: 'Silence', hush: true, block: 16 },
      { name: 'Scepter', dmg: 9, hits: 2 },
      { name: 'Hollow Edict', tilt: 1, block: 12 },
      { name: 'Endless Night', dmg: 26 }
    ]
  }
];

/* Text shown on each half of a card. */
function effectText(fx) {
  const p = [];
  if (fx.dmg) p.push('Deal <b>' + fx.dmg + '</b>' + (fx.hits && fx.hits > 1 ? ' damage ' + fx.hits + ' times.' : ' damage.'));
  if (fx.block) p.push('Gain <b>' + fx.block + '</b> Ward.');
  if (fx.draw) p.push('Draw <b>' + fx.draw + '</b>.');
  if (fx.weak) p.push('Apply <b>' + fx.weak + '</b> Weak.');
  if (fx.energy) p.push('Gain <b>' + fx.energy + '</b> Light.');
  if (fx.heal) p.push('Heal <b>' + fx.heal + '</b> Resolve.');
  if (fx.selfDmg) p.push('Lose <b>' + fx.selfDmg + '</b> Resolve.');
  if (fx.hush) p.push('Hush the Horizon.');
  if (fx.dawnDamageBonus) p.push('Dawn halves deal <b>+' + fx.dawnDamageBonus + '</b> this turn.');
  if (fx.duskWeakBonus) p.push('Dusk halves apply <b>+' + fx.duskWeakBonus + '</b> Weak this turn.');
  if (fx.doubleTilt) p.push('Horizon shifts <b>twice</b>.');
  if (fx.echo) p.push('Echo: next card this turn plays twice.');
  if (fx.purge) p.push('Purge: remove from deck.');
  return p.join(' ');
}
function stripTags(html) { return String(html).replace(/<[^>]*>/g, ''); }
function shuffle(arr, rng) {
  const a = arr.slice();
  const r = rng || Math.random;
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function minInt(a, b) { return a < b ? a : b; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* Seeded RNG for Daily Runs. */
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function makeRng(seed) {
  let a = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  const r = function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.state = function () { return a >>> 0; };
  r.restore = function (s) { a = s >>> 0; };
  return r;
}

/* Merge the Expansion worker's data. Tolerates the file being absent. */
(function mergeExpansion() {
  const ex = (typeof window !== 'undefined' && window.HL_EXPANSION) || {};
  if (ex.icons && typeof ex.icons === 'object') {
    Object.keys(ex.icons).forEach(function (k) { ICON_PATHS[k] = ex.icons[k]; });
  }
  if (ex.cards && typeof ex.cards === 'object') {
    Object.keys(ex.cards).forEach(function (id) {
      const base = CARDS[id] || {};
      const add = ex.cards[id] || {};
      CARDS[id] = Object.assign({}, base, add, {
        dawn: Object.assign({}, base.dawn || {}, add.dawn || {}),
        dusk: Object.assign({}, base.dusk || {}, add.dusk || {})
      });
    });
  }
  if (Array.isArray(ex.boons)) {
    ex.boons.forEach(function (b) {
      if (!b || !b.id) return;
      const i = BOONS.findIndex(function (x) { return x.id === b.id; });
      if (i >= 0) BOONS[i] = Object.assign({}, BOONS[i], b);
      else BOONS.push(b);
    });
  }
  const extraFoes = Array.isArray(ex.enemies) ? ex.enemies.filter(function (e) { return e && e.id && e.id !== 'king'; }) : [];
  if (!extraFoes.some(function (e) { return e.id === 'glasswright'; })) extraFoes.push(FALLBACK_GLASSWRIGHT);
  const last = ENEMIES.pop();
  extraFoes.forEach(function (e) { if (!ENEMIES.some(function (x) { return x.id === e.id; })) ENEMIES.push(e); });
  last.numeral = 'IV';
  ENEMIES.push(last);
})();
