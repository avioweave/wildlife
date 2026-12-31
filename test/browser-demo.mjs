// Headless browser check + screenshots for the wildlife demo.
//   NODE_PATH=/home/ai/.hermes/node/lib/node_modules node test/browser-demo.mjs [baseUrl] [outDir] [--gpu]
// Serve the repo root first (python3 -m http.server 18741 --bind 127.0.0.1).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:18741').replace(/\/$/, '');
const out = args.filter((a) => !a.startsWith('--'))[1] || path.resolve('docs/screenshots');
const gpu = args.includes('--gpu');
fs.mkdirSync(out, { recursive: true });

const launchArgs = gpu
  ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: launchArgs });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(base + '/docs/', { waitUntil: 'load' });
await page.waitForFunction(() => window.demo, null, { timeout: 60000 });
await page.evaluate(() => window.demo.pause());

const speciesKeys = await page.evaluate(() => window.demo.SPECIES_KEYS);
const catalog = await page.evaluate(() => window.demo.getSpecies && {});

const results = { shots: [], checks: [] };

async function readPixelVariety() {
  return page.evaluate(() => {
    const canvas = document.getElementById('scene');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const w = canvas.width, h = canvas.height;
    const b = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
    const seen = new Set();
    for (let i = 0; i < b.length; i += 4 * 211) seen.add((b[i] >> 3) << 10 | (b[i + 1] >> 3) << 5 | (b[i + 2] >> 3));
    return seen.size;
  });
}

for (const key of speciesKeys) {
  await page.evaluate((k) => window.demo.setSpecies(k), key);
  await page.evaluate(() => window.demo.advance(0.5));
  const modeOptions = await page.$$eval('#mode option', (opts) => opts.map((o) => o.value));
  const modeHashes = {};
  for (const mode of modeOptions) {
    await page.evaluate((m) => window.demo.setMode(m), mode);
    await page.evaluate(() => window.demo.advance(1.0));
    await page.waitForTimeout(80); // let the compositor actually paint the latest WebGL frame
    const file = path.join(out, `${key}-${mode}.png`);
    const buf = await page.locator('#scene').screenshot({ path: file });
    modeHashes[mode] = crypto.createHash('md5').update(buf).digest('hex');
    const colors = await readPixelVariety();
    results.shots.push({ key, mode, file, colors });
    results.checks.push({ name: `${key}-${mode}`, ok: colors > 8 });
    console.log(key, mode, 'colors=', colors);
  }
  // Real proof the animation changes the pose, not just that pixels exist: a species with 2+ modes must
  // render visibly different frames between them (idle vs its own locomotion), not an identical screenshot.
  if (modeOptions.length > 1) {
    const hashes = Object.values(modeHashes);
    const allSame = hashes.every((h) => h === hashes[0]);
    results.checks.push({ name: `${key}-modes-render-differently`, ok: !allSame });
    if (allSame) console.log(`WARNING: ${key} rendered an identical frame for every mode:`, modeHashes);
  }
}

// Bullfrog metamorphosis: tail should shrink and legs grow as age increases.
await page.evaluate(() => window.demo.setSpecies('american-bullfrog'));
const morphs = [];
for (const age of [0.05, 0.1, 0.6, 1.1, 3]) {
  const m = await page.evaluate((a) => { window.demo.setAge(a); return window.demo.getMorph(); }, age);
  morphs.push({ age, stage: m.stage, tailFrac: m.tailFrac, legFrac: m.legFrac });
}
console.log('bullfrog morph timeline:', morphs);
const tailDecreasing = morphs.every((m, i) => i === 0 || m.tailFrac <= morphs[i - 1].tailFrac + 1e-6);
const legIncreasing = morphs.every((m, i) => i === 0 || m.legFrac >= morphs[i - 1].legFrac - 1e-6);
results.checks.push({ name: 'bullfrog-tail-monotonic-decrease', ok: tailDecreasing });
results.checks.push({ name: 'bullfrog-leg-monotonic-increase', ok: legIncreasing });

results.checks.push({ name: 'no-console-errors', ok: errors.length === 0 });
if (errors.length) console.log('console/page errors:', errors);

await browser.close();

const failed = results.checks.filter((c) => !c.ok);
console.log(`\n${results.checks.length - failed.length}/${results.checks.length} checks passed`);
if (failed.length) {
  console.log('FAILED:', failed);
  process.exit(1);
}
console.log('All browser checks passed.');
