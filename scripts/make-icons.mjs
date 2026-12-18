// Generates the PWA icons with no dependencies: a split sun/moon disc on a
// dark violet sky. Run with `npm run icons` (or `node scripts/make-icons.mjs`).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'icons');
mkdirSync(outDir, { recursive: true });

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Deterministic stars in normalized coordinates.
const stars = (() => {
  const r = rng(0x5eed1e);
  const list = [];
  for (let i = 0; i < 46; i++) {
    const x = r();
    const y = r() * 0.92;
    const rad = 0.0025 + r() * 0.0055;
    const a = 0.25 + r() * 0.6;
    list.push({ x, y, rad, a });
  }
  return list;
})();

function shade(u, v, maskable) {
  // u, v in [0, 1], origin top-left.
  const cx = 0.5;
  const cy = 0.5;
  const dx = u - cx;
  const dy = v - cy;
  const d = Math.hypot(dx, dy);

  // Sky: deep violet gradient with a soft halo behind the disc.
  const top = hex('#070812');
  const bot = hex('#1a0d2a');
  const skyT = smooth(0, 1, v);
  let r = mix(top[0], bot[0], skyT);
  let g = mix(top[1], bot[1], skyT);
  let b = mix(top[2], bot[2], skyT);

  const halo = Math.exp(-Math.pow(d / 0.46, 2)) * 0.5;
  r += 92 * halo;
  g += 58 * halo;
  b += 150 * halo;

  // Stars (skip the disc area).
  for (const s of stars) {
    const sd = Math.hypot(u - s.x, v - s.y);
    if (sd < s.rad) {
      const k = s.a * (1 - sd / s.rad) * 0.9;
      r = mix(r, 255, k);
      g = mix(g, 236, k);
      b = mix(b, 200, k);
    }
  }

  // Disc geometry.
  const R = maskable ? 0.265 : 0.285;
  const ringR = R + 0.022;
  const ringW = 0.012;

  // Outer ring: gold on the right, violet on the left.
  const ringD = Math.abs(d - ringR);
  if (ringD < ringW) {
    const edge = 1 - smooth(ringW * 0.55, ringW, ringD);
    const side = smooth(-0.035, 0.035, dx);
    const gold = hex('#ffd27a');
    const violet = hex('#b79cff');
    const rr = mix(violet[0], gold[0], side);
    const gg = mix(violet[1], gold[1], side);
    const bb = mix(violet[2], gold[2], side);
    r = mix(r, rr, edge);
    g = mix(g, gg, edge);
    b = mix(b, bb, edge);
  }

  // Disc body.
  if (d < R) {
    const edge = 1 - smooth(R - 0.006, R, d);
    const split = smooth(-0.004, 0.004, dx); // 0 = left (moon), 1 = right (sun)
    // Moon side: deep indigo with a soft inner glow and craters.
    let mr = 26, mg = 22, mb = 62;
    const mGlow = Math.exp(-Math.pow((d / R) / 0.75, 2)) * 0.35;
    mr += 40 * mGlow; mg += 30 * mGlow; mb += 90 * mGlow;
    const craters = [
      [0.41, 0.42, 0.035], [0.37, 0.56, 0.022], [0.45, 0.62, 0.018], [0.34, 0.47, 0.014],
    ];
    for (const [ccx, ccy, cr] of craters) {
      const cd = Math.hypot(u - ccx, v - ccy);
      if (cd < cr) {
        const k = (1 - smooth(cr * 0.6, cr, cd)) * 0.5;
        mr = mix(mr, 12, k); mg = mix(mg, 10, k); mb = mix(mb, 36, k);
      }
    }
    // Sun side: warm radial gradient.
    const sunT = clamp((d / R) * 0.9 + (v - 0.5) * 0.25);
    const sunHi = hex('#fff0c9');
    const sunMid = hex('#ffc86f');
    const sunLo = hex('#f08a3c');
    let sr, sg, sb;
    if (sunT < 0.55) {
      const t = sunT / 0.55;
      sr = mix(sunHi[0], sunMid[0], t); sg = mix(sunHi[1], sunMid[1], t); sb = mix(sunHi[2], sunMid[2], t);
    } else {
      const t = (sunT - 0.55) / 0.45;
      sr = mix(sunMid[0], sunLo[0], t); sg = mix(sunMid[1], sunLo[1], t); sb = mix(sunMid[2], sunLo[2], t);
    }
    // A few soft rays on the sun side.
    const ang = Math.atan2(dy, dx);
    const ray = 0.5 + 0.5 * Math.cos(ang * 12);
    const rayK = Math.pow(ray, 6) * 0.12 * smooth(0.15, 0.55, d / R);
    sr = mix(sr, 255, rayK); sg = mix(sg, 248, rayK); sb = mix(sb, 220, rayK);

    const dr = mix(mr, sr, split);
    const dg = mix(mg, sg, split);
    const db = mix(mb, sb, split);
    r = mix(r, dr, edge);
    g = mix(g, dg, edge);
    b = mix(b, db, edge);

    // Thin bright seam down the middle.
    const seam = Math.exp(-Math.pow(dx / 0.006, 2)) * (d < R ? 1 : 0) * 0.55;
    r = mix(r, 255, seam); g = mix(g, 246, seam); b = mix(b, 220, seam);
  }

  // Horizon arc below the disc: a thin gold-to-violet line.
  const arcY = 0.79;
  const arc = Math.abs(v - (arcY - 0.035 * Math.cos((u - 0.5) * Math.PI * 1.4)));
  if (arc < 0.0045 && u > 0.14 && u < 0.86) {
    const k = (1 - smooth(0.0015, 0.0045, arc)) * 0.55;
    const side = smooth(0.2, 0.8, u);
    r = mix(r, mix(183, 255, side), k);
    g = mix(g, mix(156, 210, side), k);
    b = mix(b, mix(255, 122, side), k);
  }

  // Subtle vignette.
  const vig = smooth(0.55, 0.95, Math.hypot(u - 0.5, v - 0.5));
  r *= 1 - vig * 0.35; g *= 1 - vig * 0.35; b *= 1 - vig * 0.35;

  return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
}

function render(size, maskable) {
  const ss = 3;
  const W = size * ss;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (x * ss + sx + 0.5) / W;
          const v = (y * ss + sy + 0.5) / W;
          const c = shade(u, v, maskable);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const n = ss * ss;
      const i = (y * size + x) * 4;
      rgba[i] = Math.round(r / n);
      rgba[i + 1] = Math.round(g / n);
      rgba[i + 2] = Math.round(b / n);
      rgba[i + 3] = 255;
    }
  }
  return rgba;
}

// Minimal PNG encoder (RGBA, 8-bit, filter 0).
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
];

for (const t of targets) {
  const rgba = render(t.size, t.maskable);
  const out = join(outDir, t.file);
  writeFileSync(out, png(t.size, rgba));
  console.log(`wrote ${t.file} (${t.size}x${t.size}, ${(rgba.length / 1024).toFixed(0)} KiB raw)`);
}
