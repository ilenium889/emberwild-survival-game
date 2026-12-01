// Take the 4 real screenshots for the bounty dossier.
// Usage: node take-screenshots.mjs
// Serves game/ from disk via request interception (same trick as test-game).
import { readFile, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = join(ROOT, 'game');
const OUT_DIR = join(ROOT, 'screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

const SHOTS = [
  { name: '1-day', preset: 'day', caption: 'Daytime gathering — chop a tree by the pond' },
  { name: '2-night', preset: 'night', caption: 'Night danger — wolves close in around the campfire' },
  { name: '3-craft', preset: 'craft', caption: 'Crafting bench and inventory after a day of gathering' },
  { name: '4-survive', preset: 'survive', caption: 'Day 3 — camp built, wolves beaten, score on the board' },
];

const browser = await chromium.launch({ executablePath: '/opt/hatch/bin/hatch-chromium-sandbox' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== 'http://emberwild.test') return route.continue();
  const file = join(GAME_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(GAME_DIR) || !existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
  return route.fulfill({ status: 200, contentType: MIME[extname(file)] || 'application/octet-stream', body: await readFile(file) });
});

for (const shot of SHOTS) {
  await page.goto(`http://emberwild.test/index.html?shot=${shot.preset}&seed=1`);
  await page.waitForTimeout(3000); // let the scene settle (particles, lighting)
  const path = join(OUT_DIR, `${shot.name}.jpg`);
  await page.screenshot({ path, type: 'jpeg', quality: 85 });
  const { size } = await stat(path);
  const state = await page.evaluate(() => {
    const s = window.__emberwild.state;
    return { mode: s.mode, day: s.day, wolves: s.wolves.length, fires: s.fires.length, tents: s.tents.length };
  });
  console.log(`${shot.name}.jpg  ${(size / 1024).toFixed(1)} KiB  ${JSON.stringify(state)}  — ${shot.caption}`);
  if (size > 256 * 1024) console.log('  !! OVER 256 KiB LIMIT');
}
console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
