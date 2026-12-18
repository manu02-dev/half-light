// Downloads the four local woff2 fonts from Google Fonts.
// Idempotent: skips files that already exist unless --force is passed.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'fonts');
const force = process.argv.includes('--force');

const TARGETS = [
  {
    file: 'cinzel.woff2',
    family: 'Cinzel',
    spec: 'Cinzel:wght@400..900',
    style: 'normal',
  },
  {
    file: 'cormorant.woff2',
    family: 'Cormorant Garamond',
    spec: 'Cormorant+Garamond:ital,wght@0,300..700',
    style: 'normal',
  },
  {
    file: 'cormorant-italic.woff2',
    family: 'Cormorant Garamond',
    spec: 'Cormorant+Garamond:ital,wght@1,300..700',
    style: 'italic',
  },
  {
    file: 'outfit.woff2',
    family: 'Outfit',
    spec: 'Outfit:wght@100..900',
    style: 'normal',
  },
];

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function parseFaces(css) {
  const faces = [];
  const blockRe = /@font-face\s*\{([\s\S]*?)\}/g;
  let m;
  while ((m = blockRe.exec(css))) {
    const body = m[1];
    const get = (prop) => {
      const r = body.match(new RegExp(`${prop}\\s*:\\s*([^;]+);`, 'i'));
      return r ? r[1].trim() : '';
    };
    const urlMatch = body.match(/url\((https:\/\/[^)]+\.woff2)\)/i);
    if (!urlMatch) continue;
    faces.push({
      family: get('font-family').replace(/^['"]|['"]$/g, ''),
      style: get('font-style') || 'normal',
      weight: get('font-weight') || '400',
      unicodeRange: get('unicode-range'),
      url: urlMatch[1],
    });
  }
  return faces;
}

function pickFace(faces, family, style) {
  const candidates = faces.filter(
    (f) => f.family.toLowerCase() === family.toLowerCase() && f.style === style
  );
  if (!candidates.length) return null;
  // Prefer the latin subset (U+0000-00FF), which is the last block Google serves.
  const latin = candidates.find((f) => /U\+0000-00FF/i.test(f.unicodeRange));
  return latin || candidates[candidates.length - 1];
}

async function fetchFace(target) {
  const cssUrl = `https://fonts.googleapis.com/css2?family=${target.spec}&display=swap`;
  const cssRes = await fetch(cssUrl, { headers: { 'User-Agent': UA } });
  if (!cssRes.ok) throw new Error(`Google Fonts CSS ${cssRes.status} for ${target.family}`);
  const css = await cssRes.text();
  const face = pickFace(parseFaces(css), target.family, target.style);
  if (!face) throw new Error(`No woff2 face found for ${target.family} (${target.style})`);
  const fontRes = await fetch(face.url, { headers: { 'User-Agent': UA } });
  if (!fontRes.ok) throw new Error(`Font download ${fontRes.status} for ${target.file}`);
  const buf = Buffer.from(await fontRes.arrayBuffer());
  if (buf.length < 1000 || buf.subarray(0, 4).toString('latin1') !== 'wOF2') {
    throw new Error(`Downloaded ${target.file} is not a woff2 file`);
  }
  return buf;
}

mkdirSync(outDir, { recursive: true });
const todo = TARGETS.filter((t) => force || !existsSync(join(outDir, t.file)));
if (!todo.length) {
  console.log('All fonts already exist in assets/fonts (use --force to re-download).');
  process.exit(0);
}

let failed = 0;
for (const target of todo) {
  try {
    const buf = await fetchFace(target);
    writeFileSync(join(outDir, target.file), buf);
    console.log(`wrote assets/fonts/${target.file} (${(buf.length / 1024).toFixed(1)} KiB)`);
  } catch (err) {
    failed++;
    console.error(`failed ${target.file}: ${err.message}`);
  }
}
if (failed) {
  console.error(`${failed} font(s) failed. Existing files were left untouched.`);
  process.exit(1);
}
