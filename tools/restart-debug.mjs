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
await page.evaluate(() => {
  const s = window.__emberwild.state;
  s.player.x = 200; s.player.y = 200; s.player.health = 0;
});
await page.waitForTimeout(600);
console.log('mode before R:', await page.evaluate(() => window.__emberwild.state.mode));
// Probe: does a keydown listener see KeyR at all?
await page.evaluate(() => {
  window.__rSeen = 0;
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyR') window.__rSeen++; });
});
await page.keyboard.press('KeyR');
await page.waitForTimeout(400);
console.log('R keydowns seen by probe:', await page.evaluate(() => window.__rSeen));
console.log('mode after R key:', await page.evaluate(() => window.__emberwild.state.mode));
// Try the button instead.
await page.click('#restart-btn');
await page.waitForTimeout(400);
console.log('mode after button click:', await page.evaluate(() => window.__emberwild.state.mode));
await browser.close();
