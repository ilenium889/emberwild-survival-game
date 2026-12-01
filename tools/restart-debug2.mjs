import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const browser = await chromium.launch({ executablePath: '/opt/hatch/bin/hatch-chromium-sandbox' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERR:', m.text()); });
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== 'http://emberwild.test') return route.continue();
  const file = join(GAME_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(GAME_DIR) || !existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
  return route.fulfill({ status: 200, contentType: MIME[extname(file)] || 'application/octet-stream', body: await readFile(file) });
});
await page.goto('http://emberwild.test/index.html?seed=1');
await page.waitForTimeout(800);
await page.keyboard.press('Space');
await page.waitForTimeout(300);
// Is the rAF loop alive? Sample state.time twice.
const t1 = await page.evaluate(() => window.__emberwild.state.time);
await page.waitForTimeout(500);
const t2 = await page.evaluate(() => window.__emberwild.state.time);
console.log('loop alive (time advancing):', t1, '->', t2, t2 > t1);
// Force game over.
await page.evaluate(() => {
  const s = window.__emberwild.state;
  s.player.x = 200; s.player.y = 200; s.player.health = 0;
});
await page.waitForTimeout(600);
console.log('mode:', await page.evaluate(() => window.__emberwild.state.mode));
console.log('overlay display:', await page.evaluate(() => getComputedStyle(document.getElementById('over-screen')).display));
console.log('overlay inline display:', await page.evaluate(() => document.getElementById('over-screen').style.display));
console.log('button box:', await page.evaluate(() => { const r = document.getElementById('restart-btn').getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y }; }));
// Loop still alive after game over?
const t3 = await page.evaluate(() => window.__emberwild.state.time);
await page.waitForTimeout(500);
const t4 = await page.evaluate(() => window.__emberwild.state.time);
console.log('loop alive after over:', t3, '->', t4, t4 > t3);
// Press R and watch mode over 1.5s.
await page.keyboard.press('KeyR');
for (let i = 0; i < 3; i++) {
  await page.waitForTimeout(500);
  console.log(`mode +${(i + 1) * 0.5}s after R:`, await page.evaluate(() => window.__emberwild.state.mode));
}
await browser.close();
