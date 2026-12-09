// Checks the built package the way a consumer sees it: every export entry loads (ESM and CJS), exposes the
// documented API, the core entry has no React / browser globals, and the published file list is clean.
import { execFileSync } from 'node:child_process';
import Module, { register } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

// react-native cannot be loaded in plain Node (it ships Flow source), so stub it like a bundler alias would.
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s, c, n) { if (s === 'react-native') return { url: 'data:text/javascript,export const View = () => null; export const Image = () => null;', shortCircuit: true }; return n(s, c); }"));
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  return request === 'react-native' ? { View() {}, Image() {} } : originalLoad.call(this, request, ...rest);
};

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const require = createRequire(import.meta.url);
let failed = 0;
const check = (ok, message) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
  if (!ok) failed++;
};

// 1. every file referenced by "exports" exists
const files = new Set();
const walk = (v) => (typeof v === 'string' ? files.add(v) : v && typeof v === 'object' && Object.values(v).forEach(walk));
walk(pkg.exports);
[pkg.main, pkg.module, pkg.types, pkg['react-native']].forEach((f) => f && files.add(f));
for (const f of files) if (f.startsWith('./dist')) check(existsSync(path.join(root, f)), `exists ${f}`);

// 2. API surface
const core = ['generateQR', 'generateQRSync', 'generateQRBase64', 'generateQRSVG', 'generateQRDataURL', 'getSupportedTypes', 'validateQRData', 'registerQRType', 'decryptQRPayload', 'QRError', 'QRValidationError', 'QRCapacityError', 'QRRenderError', 'QREncryptionError', 'QR_TYPES', 'isValidEmail', 'isValidPhone', 'isValidUrl', 'isValidUpiId', 'isValidHexColor'];
const entries = { '.': [...core, 'QRCode'], './core': core, './native': [...core, 'QRCode'] };
for (const [entry, names] of Object.entries(entries)) {
  const sub = entry === '.' ? '' : entry.slice(1);
  const dist = sub ? `dist/${sub.slice(1)}` : 'dist/index';
  const esm = await import(pathToFileURL(path.join(root, `${dist}.js`)).href).catch((e) => ({ error: e }));
  const cjs = (() => { try { return require(path.join(root, `${dist}.cjs`)); } catch (e) { return { error: e }; } })();
  for (const [kind, mod] of [['esm', esm], ['cjs', cjs]]) {
    const missing = names.filter((n) => typeof mod[n] === 'undefined');
    check(!mod.error && missing.length === 0, `${entry} (${kind}) exports ${names.length} names${missing.length ? ` — missing: ${missing}` : ''}${mod.error ? ` — ${mod.error.message}` : ''}`);
  }
  // 3. it actually works
  if (esm.generateQR) {
    const r = await esm.generateQR({ type: 'text', data: 'Hello World' });
    check(r.success && r.data.startsWith('data:image/png;base64,'), `${entry} esm generateQR works`);
    check(esm.getSupportedTypes().length >= 26, `${entry} esm supports ${esm.getSupportedTypes().length} types`);
  }
  if (cjs.generateQR) check((await cjs.generateQR({ type: 'text', data: 'Hello World' })).success, `${entry} cjs generateQR works`);
}

// 4. the core entry must not pull in React, React Native or browser globals (SSR safety)
const distFiles = readdirSync(path.join(root, 'dist')).filter((f) => /\.(js|cjs)$/.test(f));
const read = (f) => readFileSync(path.join(root, 'dist', f), 'utf8');
for (const f of ['core.js', 'core.cjs']) check(!/react/.test(read(f).replace(/require\("\.\/chunk[^"]*"\)|from "\.\/chunk[^"]*"/g, '')), `${f} does not import react`);
for (const f of distFiles) check(!/\b(window|document|navigator|localStorage)\b\s*[.\[]/.test(read(f)), `${f} has no browser-global access`);
check(!/from ["']react-native["']|require\(["']react-native["']\)/.test(read('index.js') + read('index.cjs')), 'web entry does not import react-native');
check(!/react-dom/.test(distFiles.map(read).join('')), 'no react-dom dependency');

// 5. what npm would publish
const pack = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, shell: true }).toString());
const published = pack[0].files.map((f) => f.path);
check(published.every((f) => /^(dist\/|docs\/images\/|README\.md$|CHANGELOG\.md$|LICENSE$|package\.json$)/.test(f)), `published files are clean (${published.length} files, ${(pack[0].size / 1024).toFixed(0)} kB)`);
check(!published.some((f) => /^(src|tests|examples|scripts|node_modules)\//.test(f)), 'no src / tests / examples published');

console.log(failed ? `\n${failed} check(s) failed` : '\nAll package checks passed');
process.exit(failed ? 1 : 0);
