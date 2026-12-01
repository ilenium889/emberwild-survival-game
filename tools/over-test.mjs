import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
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
await page.goto('http://emberwild.test/index.html?seed=1');
await page.waitForTimeout(800);
await page.keyboard.press('Space');
await page.waitForTimeout(300);
// Move away from any fire, drop health to 0, wait for the loop to notice.
await page.evaluate(() => {
  const s = window.__emberwild.state;
  s.player.x = 200; s.player.y = 200;
  s.player.health = 0;
});
await page.waitForTimeout(800);
const over = await page.evaluate(() => ({
  mode: window.__emberwild.state.mode,
  overVisible: getComputedStyle(document.getElementById('over-screen')).display,
  stats: document.getElementById('over-stats').textContent,
}));
console.log('GAMEOVER', JSON.stringify(over));
await page.keyboard.press('KeyR');
await page.waitForTimeout(500);
const re = await page.evaluate(() => ({ mode: window.__emberwild.state.mode, hp: Math.round(window.__emberwild.state.player.health), day: window.__emberwild.state.day }));
console.log('RESTART', JSON.stringify(re));
console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
