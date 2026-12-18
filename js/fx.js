/* ───────────────── HALF-LIGHT · night sky & living sound ───────────────── */
'use strict';

function initSky() {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, stars = [], embers = [], shoot = null, nextShoot = 5, last = 0;

  function build() {
    const starCount = clamp(Math.round(w * h / 15000), 40, 130);
    const emberCount = clamp(Math.round(w / 42), 14, 44);
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({ x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 1.15, a: 0.25 + Math.random() * 0.6, sp: 0.35 + Math.random() * 1.2, ph: Math.random() * 6.28, cool: Math.random() < 0.32 });
    }
    embers = [];
    for (let i = 0; i < emberCount; i++) {
      embers.push({ x: Math.random() * w, y: Math.random() * h, r: 0.9 + Math.random() * 1.9, vy: 7 + Math.random() * 16, amp: 8 + Math.random() * 22, fr: 0.25 + Math.random() * 0.5, ph: Math.random() * 6.28, cool: Math.random() < 0.38, a: 0.3 + Math.random() * 0.5 });
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function frame(t) {
    const now = t / 1000;
    const dt = last ? Math.min(0.05, now - last) : 0;
    last = now;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = s.a * (reduce ? 1 : 0.68 + 0.32 * Math.sin(now * s.sp + s.ph));
      ctx.beginPath();
      ctx.fillStyle = s.cool ? 'rgba(205,195,255,' + a.toFixed(3) + ')' : 'rgba(255,236,205,' + a.toFixed(3) + ')';
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      if (!reduce && dt > 0) {
        e.y -= e.vy * dt;
        if (e.y < -12) { e.y = h + 12; e.x = Math.random() * w; }
      }
      const age = 1 - e.y / (h + 12);
      const fade = Math.sin(clamp(age, 0, 1) * Math.PI) * e.a;
      if (fade <= 0.01) continue;
      const x = e.x + (reduce ? 0 : Math.sin(now * e.fr + e.ph) * e.amp);
      const core = e.cool ? 'rgba(198,165,255,' : 'rgba(255,205,130,';
      ctx.beginPath();
      ctx.fillStyle = core + (fade * 0.16).toFixed(3) + ')';
      ctx.arc(x, e.y, e.r * 4.2, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = core + fade.toFixed(3) + ')';
      ctx.arc(x, e.y, e.r, 0, 6.2832);
      ctx.fill();
    }

    if (!reduce) {
      nextShoot -= dt;
      if (nextShoot <= 0 && !shoot) {
        shoot = { x: (0.12 + Math.random() * 0.55) * w, y: (0.05 + Math.random() * 0.26) * h, vx: 420 + Math.random() * 190, vy: 120 + Math.random() * 70, life: 0, ttl: 0.8 };
        nextShoot = 8 + Math.random() * 9;
      }
      if (shoot) {
        shoot.life += dt;
        shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt;
        const k = 1 - shoot.life / shoot.ttl;
        if (k <= 0) { shoot = null; }
        else {
          const tx = shoot.x - shoot.vx * 0.1, ty = shoot.y - shoot.vy * 0.1;
          const g = ctx.createLinearGradient(shoot.x, shoot.y, tx, ty);
          g.addColorStop(0, 'rgba(255,246,225,' + (0.85 * k).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255,246,225,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(tx, ty); ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

/* Tiny synthesizer. No audio files, no waiting. */
const Sound = {
  ctx: null, master: null, enabled: true, ambientStarted: false,

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.62 : 0;
      this.master.connect(this.ctx.destination);
      this.startAmbient();
    } catch (e) { this.ctx = null; }
  },

  setEnabled(on) {
    this.enabled = !!on;
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.enabled ? 0.62 : 0, t, 0.06);
      if (this.enabled && this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
    }
  },

  startAmbient() {
    if (this.ambientStarted || !this.ctx) return;
    this.ambientStarted = true;
    const c = this.ctx;
    const bus = c.createGain(); bus.gain.value = 0; bus.connect(this.master);
    const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 360; filter.Q.value = 0.6; filter.connect(bus);
    const notes = [[55, 'triangle', 0.11], [82.41, 'triangle', 0.055], [110, 'sine', 0.075], [164.81, 'sine', 0.02]];
    for (let i = 0; i < notes.length; i++) {
      const o = c.createOscillator(); o.type = notes[i][1]; o.frequency.value = notes[i][0]; o.detune.value = i % 2 ? 5 : -5;
      const g = c.createGain(); g.gain.value = notes[i][2];
      o.connect(g); g.connect(filter); o.start();
    }
    const lfo = c.createOscillator(); lfo.frequency.value = 0.055;
    const lg = c.createGain(); lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(bus.gain); lfo.start();
    bus.gain.setTargetAtTime(0.15, c.currentTime, 2.2);
  },

  tone(freq, dur, opt) {
    if (!this.ctx || !this.enabled) return;
    const o = opt || {};
    try {
      const c = this.ctx, t0 = c.currentTime + (o.when || 0);
      const osc = c.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(freq, t0);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
      const g = c.createGain(); const vol = o.vol || 0.06;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    } catch (e) {}
  },

  noise(dur, opt) {
    if (!this.ctx || !this.enabled) return;
    const o = opt || {};
    try {
      const c = this.ctx, t0 = c.currentTime + (o.when || 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 800; f.Q.value = o.q || 0.7;
      const g = c.createGain(); g.gain.value = o.vol || 0.06;
      g.gain.setValueAtTime(o.vol || 0.06, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch (e) {}
  },

  seq(freqs, step, dur, opt) {
    const o = opt || {};
    for (let i = 0; i < freqs.length; i++) {
      this.tone(freqs[i], dur, { type: o.type || 'triangle', vol: o.vol || 0.055, when: i * step, slide: o.slide });
    }
  },

  play(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'ui': this.tone(620, 0.08, { type: 'sine', vol: 0.035 }); break;
      case 'playDawn':
        this.seq([392, 523.25, 659.25], 0.045, 0.44, { vol: 0.055 });
        this.tone(1046.5, 0.5, { type: 'sine', vol: 0.028, when: 0.12 });
        this.noise(0.18, { freq: 5200, q: 0.5, vol: 0.018 });
        break;
      case 'playDusk':
        this.seq([329.63, 246.94, 196], 0.06, 0.55, { vol: 0.06 });
        this.tone(130.81, 0.6, { type: 'sine', vol: 0.06 });
        break;
      case 'dmg':
        this.tone(185, 0.2, { type: 'sine', vol: 0.12, slide: 68 });
        this.noise(0.13, { freq: 480, q: 0.8, vol: 0.11 });
        break;
      case 'block':
        this.tone(880, 0.16, { type: 'sine', vol: 0.04 });
        this.tone(1318.5, 0.24, { type: 'sine', vol: 0.03, when: 0.035 });
        this.noise(0.12, { freq: 3200, q: 1, vol: 0.028 });
        break;
      case 'weak':
        this.tone(392, 0.32, { type: 'sine', vol: 0.055, slide: 246.94 });
        this.tone(466.16, 0.28, { type: 'triangle', vol: 0.026, slide: 293.66, when: 0.05 });
        break;
      case 'draw':
        this.tone(659.25, 0.12, { type: 'triangle', vol: 0.035 });
        this.tone(880, 0.15, { type: 'triangle', vol: 0.028, when: 0.04 });
        break;
      case 'energy':
        this.tone(783.99, 0.2, { type: 'triangle', vol: 0.05 });
        this.tone(1174.66, 0.3, { type: 'sine', vol: 0.04, when: 0.06 });
        break;
      case 'hurt':
        this.tone(130, 0.34, { type: 'triangle', vol: 0.13, slide: 55 });
        this.noise(0.2, { freq: 260, q: 0.6, vol: 0.15 });
        break;
      case 'enemyAttack':
        this.tone(150, 0.24, { type: 'triangle', vol: 0.09, slide: 82 });
        this.noise(0.1, { freq: 700, q: 0.8, vol: 0.07 });
        break;
      case 'hush':
        this.noise(0.4, { freq: 560, q: 0.35, vol: 0.055 });
        this.tone(246.94, 0.5, { type: 'sine', vol: 0.05, slide: 130.81 });
        break;
      case 'omenDay':
        this.seq([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.055, 0.8, { vol: 0.052 });
        this.noise(0.42, { freq: 5200, q: 0.4, vol: 0.026 });
        break;
      case 'omenNight':
        this.seq([146.83, 220, 293.66, 369.99], 0.075, 0.95, { type: 'sine', vol: 0.07 });
        this.tone(880, 0.6, { type: 'sine', vol: 0.018, when: 0.2 });
        break;
      case 'reward':
        this.seq([523.25, 659.25, 783.99, 1046.5], 0.075, 0.6, { vol: 0.045 });
        break;
      case 'win':
        this.seq([261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5], 0.095, 1.15, { vol: 0.055 });
        this.noise(0.7, { freq: 4200, q: 0.4, vol: 0.02 });
        break;
      case 'lose':
        this.seq([220, 174.61, 146.83, 110], 0.18, 1.2, { type: 'sine', vol: 0.075 });
        break;
      case 'error':
        this.tone(150, 0.11, { type: 'square', vol: 0.016 });
        break;
      default: break;
    }
  }
};
