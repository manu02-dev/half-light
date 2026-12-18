// Builds the deployable static site into dist/.
// - Cleans dist/
// - Copies the public allowlist
// - Writes dist/file-manifest.json (used by the live-sync workflow)
// - Verifies every local src/href in index.html and every manifest icon exists
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const REQUIRED = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'styles.css',
  'styles-game.css',
  'styles-cards.css',
  'styles-overlays.css',
  'styles-extra.css',
  'styles-expansion.css',
  'styles-codex.css',
  'styles-atmosphere.css',
  'styles-meta.css',
  'js/data.js',
  'js/art.js',
  'js/expansion.js',
  'js/art-expansion.js',
  'js/fx.js',
  'js/engine.js',
  'js/flow.js',
  'js/codex.js',
  'js/atmosphere.js',
  'js/pwa.js',
  'assets/fonts/cinzel.woff2',
  'assets/fonts/cormorant.woff2',
  'assets/fonts/cormorant-italic.woff2',
  'assets/fonts/outfit.woff2',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
];

function listFiles(dir, filter) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && filter(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function collect() {
  const files = new Set(['index.html', 'manifest.webmanifest', 'sw.js']);
  for (const name of listFiles(root, (n) => /^styles.*\.css$/.test(n))) files.add(name);
  for (const name of listFiles(join(root, 'js'), (n) => n.endsWith('.js'))) files.add(`js/${name}`);
  for (const name of listFiles(join(root, 'assets', 'fonts'), (n) => n.endsWith('.woff2'))) {
    files.add(`assets/fonts/${name}`);
  }
  for (const name of listFiles(join(root, 'assets', 'icons'), (n) => /\.(png|svg|ico)$/i.test(n))) {
    files.add(`assets/icons/${name}`);
  }
  return [...files].sort();
}

function fail(message, details = []) {
  console.error(`\nBuild failed: ${message}`);
  for (const line of details) console.error(`  - ${line}`);
  process.exit(1);
}

const files = collect();
const missing = REQUIRED.filter((f) => !existsSync(join(root, f)));
if (missing.length) {
  fail('required public files are missing:', missing);
}

// Clean and copy.
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
let totalBytes = 0;
for (const rel of files) {
  const src = join(root, rel);
  const dest = join(dist, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  totalBytes += statSync(src).size;
}

// file-manifest.json is the list of public paths (no leading slash, no self).
writeFileSync(join(dist, 'file-manifest.json'), JSON.stringify(files, null, 2) + '\n');

// Verify local references in index.html.
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const refs = new Set();
const attrRe = /\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
let match;
while ((match = attrRe.exec(html))) {
  const raw = match[1].trim();
  if (!raw) continue;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue; // data:, http:, mailto:, //
  const clean = raw.split(/[?#]/)[0];
  if (!clean) continue;
  refs.add(clean.replace(/^\.\//, ''));
}
const brokenRefs = [...refs].filter((ref) => !existsSync(join(dist, ref)));
if (brokenRefs.length) {
  fail('index.html references files that are not in dist/:', brokenRefs);
}

// Verify manifest icons.
let manifest;
try {
  manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
} catch (err) {
  fail(`manifest.webmanifest is not valid JSON: ${err.message}`);
}
const brokenIcons = (manifest.icons || [])
  .map((icon) => icon.src)
  .filter((src) => !src || !existsSync(join(dist, src)));
if (brokenIcons.length) {
  fail('manifest.webmanifest references missing icons:', brokenIcons);
}

// Verify the service worker precache list covers every public file.
const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
const precacheBlock = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
if (!precacheBlock) fail('sw.js has no PRECACHE list');
const precached = [...precacheBlock[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) =>
  m[1].replace(/^\.\//, '')
);
const missingFromSw = files.filter((f) => !precached.includes(f));
const extraInSw = precached.filter((f) => !files.includes(f));
if (missingFromSw.length || extraInSw.length) {
  fail('sw.js PRECACHE does not match the public file list:', [
    ...missingFromSw.map((f) => `missing from sw.js: ${f}`),
    ...extraInSw.map((f) => `in sw.js but not built: ${f}`),
  ]);
}

const kb = (totalBytes / 1024).toFixed(1);
console.log(`Built ${files.length} files (${kb} KiB) into ${relative(root, dist) || 'dist'}${sep}`);
console.log(`  index.html refs checked: ${refs.size}`);
console.log(`  manifest icons checked: ${(manifest.icons || []).length}`);
console.log(`  service worker precache entries: ${precached.length}`);
console.log(`  file-manifest.json: ${files.length} entries`);
