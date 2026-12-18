/* ───────────────── HALF-LIGHT · adaptive atmosphere ─────────────────
   A quiet layer that listens to the Horizon and the foe's Resolve.
   Owns: js/atmosphere.js, styles-atmosphere.css. Never edits game state. */
'use strict';

(function () {
  var layer = null;
  var flashEl = null;
  var intervalId = null;
  var flashTimer = null;
  var motionQuery = null;
  var pageHidden = false;

  var audio = {
    gesture: false,
    ctx: null,
    bus: null,
    filter: null,
    oscs: [],
    gains: [],
    started: false,
    last: { dawn: -1, dusk: -1, danger: -1 }
  };

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function num(v, fallback) { var n = Number(v); return isFinite(n) ? n : fallback; }

  function prefersReducedMotion() {
    try {
      if (!motionQuery && window.matchMedia) motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      return !!(motionQuery && motionQuery.matches);
    } catch (e) { return false; }
  }

  function getState() {
    try {
      var api = window.__halfLight;
      return api && api.state ? api.state : null;
    } catch (e) { return null; }
  }

  function getSound() {
    try {
      if (typeof Sound === 'undefined' || !Sound) return null;
      return Sound;
    } catch (e) { return null; }
  }

  /* ── visual layer ── */
  function buildLayer() {
    if (layer || !document.body) return;
    layer = document.createElement('div');
    layer.id = 'atmo-layer';
    layer.className = 'atmo-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML =
      '<div class="atmo-tint atmo-tint-dawn"></div>' +
      '<div class="atmo-tint atmo-tint-dusk"></div>' +
      '<div class="atmo-tint atmo-tint-danger"></div>' +
      '<div class="atmo-vignette"></div>' +
      '<div class="atmo-flash"></div>';
    document.body.appendChild(layer);
    flashEl = layer.querySelector('.atmo-flash');
  }

  function setVar(name, value) {
    try { document.documentElement.style.setProperty(name, value); } catch (e) {}
  }

  function refresh() {
    try {
      buildLayer();
      var st = getState();
      var dawn = 0, dusk = 0, danger = 0;

      if (st && st.screen === 'battle' && st.enemy) {
        var h = num(st.horizon, 0);
        dawn = clamp(h, 0, 3) / 3;
        dusk = clamp(-h, 0, 3) / 3;
        var maxHp = num(st.enemy.maxHp, 0);
        var hp = num(st.enemy.hp, 0);
        if (maxHp > 0) danger = clamp(1 - hp / maxHp, 0, 1);
      }

      setVar('--atmo-dawn', dawn.toFixed(3));
      setVar('--atmo-dusk', dusk.toFixed(3));
      setVar('--atmo-danger', danger.toFixed(3));

      if (layer) {
        layer.dataset.atmo = dawn > dusk + 0.05 ? 'dawn' : dusk > dawn + 0.05 ? 'dusk' : 'balanced';
      }

      updateAudio(dawn, dusk, danger);
    } catch (e) {}
  }

  function flash(kind) {
    try {
      if (!flashEl || prefersReducedMotion()) return;
      var cls = kind === 'nightfall' ? 'is-nightfall' : 'is-daybreak';
      flashEl.classList.remove('is-daybreak', 'is-nightfall');
      void flashEl.offsetWidth;
      flashEl.classList.add(cls);
      clearTimeout(flashTimer);
      flashTimer = setTimeout(function () {
        if (flashEl) flashEl.classList.remove('is-daybreak', 'is-nightfall');
      }, 650);
    } catch (e) {}
  }

  /* ── adaptive audio (reuses Sound.ctx / Sound.master) ── */
  function teardownAudio() {
    try {
      for (var i = 0; i < audio.oscs.length; i++) {
        try { audio.oscs[i].stop(); } catch (e) {}
        try { audio.oscs[i].disconnect(); } catch (e) {}
      }
      for (var j = 0; j < audio.gains.length; j++) {
        try { audio.gains[j].disconnect(); } catch (e) {}
      }
      if (audio.filter) { try { audio.filter.disconnect(); } catch (e) {} }
      if (audio.bus) { try { audio.bus.disconnect(); } catch (e) {} }
    } catch (e) {}
    audio.ctx = null;
    audio.bus = null;
    audio.filter = null;
    audio.oscs = [];
    audio.gains = [];
    audio.started = false;
    audio.last = { dawn: -1, dusk: -1, danger: -1 };
  }

  function buildAudio() {
    var snd = getSound();
    if (!snd || !snd.ctx || !snd.master || audio.started) return;
    if (audio.ctx && audio.ctx !== snd.ctx) teardownAudio();
    var c = snd.ctx;
    try {
      var bus = c.createGain();
      bus.gain.value = 0;
      var filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.4;
      filter.connect(bus);
      bus.connect(snd.master);

      /* Three quiet voices for Dawn, three for Dusk. Sum of voice gains is 0.58,
         so with the bus capped at 0.05 the layer stays well under 0.05. */
      var specs = [
        { f: 261.63, type: 'sine', g: 0.30, side: 'dawn' },
        { f: 392.00, type: 'sine', g: 0.20, side: 'dawn' },
        { f: 523.25, type: 'triangle', g: 0.08, side: 'dawn' },
        { f: 146.83, type: 'sine', g: 0.30, side: 'dusk' },
        { f: 220.00, type: 'sine', g: 0.20, side: 'dusk' },
        { f: 293.66, type: 'triangle', g: 0.08, side: 'dusk' }
      ];
      var oscs = [], gains = [];
      for (var i = 0; i < specs.length; i++) {
        var sp = specs[i];
        var osc = c.createOscillator();
        osc.type = sp.type;
        osc.frequency.value = sp.f;
        osc.detune.value = i % 2 ? 4 : -4;
        var g = c.createGain();
        g.gain.value = 0;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        oscs.push(osc);
        gains.push(g);
      }

      audio.ctx = c;
      audio.bus = bus;
      audio.filter = filter;
      audio.oscs = oscs;
      audio.gains = gains;
      audio.started = true;
      audio.last = { dawn: -1, dusk: -1, danger: -1 };
    } catch (e) {
      teardownAudio();
    }
  }

  function updateAudio(dawn, dusk, danger) {
    try {
      if (!audio.gesture || pageHidden) return;
      var snd = getSound();
      if (!snd || !snd.ctx || !snd.master) return;

      if (!snd.enabled) {
        if (audio.bus && audio.ctx === snd.ctx) {
          try { audio.bus.gain.setTargetAtTime(0, snd.ctx.currentTime, 0.25); } catch (e) {}
        }
        return;
      }

      if (audio.ctx !== snd.ctx) teardownAudio();
      if (!audio.started) buildAudio();
      if (!audio.started || !audio.bus) return;

      var last = audio.last;
      if (Math.abs(dawn - last.dawn) < 0.015 &&
          Math.abs(dusk - last.dusk) < 0.015 &&
          Math.abs(danger - last.danger) < 0.015) return;

      var c = audio.ctx;
      var now = c.currentTime;
      var dawnLevel = 0.22 + 0.78 * dawn;
      var duskLevel = 0.22 + 0.78 * dusk;
      var busTarget = 0.032 + 0.018 * danger;
      if (busTarget > 0.05) busTarget = 0.05;

      try { audio.bus.gain.setTargetAtTime(busTarget, now, 0.6); } catch (e) {}
      try { audio.filter.frequency.setTargetAtTime(480 + 260 * danger + 80 * Math.max(dawn, dusk), now, 0.8); } catch (e) {}

      /* Voice order matches buildAudio: dawn, dawn, dawn, dusk, dusk, dusk. */
      var levels = [dawnLevel, dawnLevel, dawnLevel, duskLevel, duskLevel, duskLevel];
      var base = [0.30, 0.20, 0.08, 0.30, 0.20, 0.08];
      for (var i = 0; i < audio.gains.length; i++) {
        try { audio.gains[i].gain.setTargetAtTime(base[i] * levels[i], now, 0.6); } catch (e) {}
      }

      last.dawn = dawn;
      last.dusk = dusk;
      last.danger = danger;
    } catch (e) {}
  }

  function onGesture() {
    try {
      audio.gesture = true;
      if (pageHidden) return;
      var snd = getSound();
      if (snd && snd.enabled && !snd.ctx && typeof snd.init === 'function') {
        try { snd.init(); } catch (e) {}
      }
      if (snd && snd.enabled && snd.ctx) {
        if (audio.ctx !== snd.ctx) teardownAudio();
        if (!audio.started) buildAudio();
      }
      refresh();
    } catch (e) {}
  }

  /* ── events ── */
  function onGameEvent(e) {
    try {
      var d = e && e.detail;
      if (!d) return;
      if (d.type === 'omen') flash(d.kind);
      refresh();
    } catch (err) {}
  }

  function onVisibility() {
    try {
      if (document.hidden) { pageHidden = true; teardownAudio(); }
      else { pageHidden = false; if (audio.gesture) onGesture(); refresh(); }
    } catch (e) {}
  }

  function onPageHide() {
    try { pageHidden = true; teardownAudio(); } catch (e) {}
  }

  function onPageShow() {
    try { pageHidden = false; if (audio.gesture) onGesture(); refresh(); } catch (e) {}
  }

  function init() {
    try {
      buildLayer();
      refresh();
      document.addEventListener('half-light:event', onGameEvent);
      window.addEventListener('pointerdown', onGesture, { passive: true });
      window.addEventListener('keydown', onGesture, { passive: true });
      window.addEventListener('touchstart', onGesture, { passive: true });
      window.addEventListener('pagehide', onPageHide);
      window.addEventListener('pageshow', onPageShow);
      document.addEventListener('visibilitychange', onVisibility);
      if (!intervalId) intervalId = setInterval(refresh, 500);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.HalfLightAtmosphere = { refresh: refresh };
})();
