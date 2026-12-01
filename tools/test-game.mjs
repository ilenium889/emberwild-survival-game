// Emberwild test driver: loads game/ in the sandboxed Chromium via request
// interception (no local server: the sandbox cannot reach our loopback),
// reports console errors, and exercises the game.
// Usage: node test-game.mjs [shot-name] — with no arg, runs the play test.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

const browser = await chromium.launch({ executablePath: '/opt/hatch/bin/hatch-chromium-sandbox' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('requestfailed', (r) => errors.push('REQFAIL: ' + r.url()));

// Serve the game directory from disk, so the page loads exactly like a
// static host would serve it (no file:// module restrictions).
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== 'http://emberwild.test') return route.continue();
  const file = join(GAME_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(GAME_DIR) || !existsSync(file)) {
    return route.fulfill({ status: 404, body: 'not found' });
  }
  return route.fulfill({ status: 200, contentType: MIME[extname(file)] || 'application/octet-stream', body: await readFile(file) });
});

const shot = process.argv[2];
if (shot) {
  await page.goto(`http://emberwild.test/index.html?shot=${shot}&seed=1`);
  await page.waitForTimeout(2500);
  const state = await page.evaluate(() => {
    const s = window.__emberwild?.state;
    return s ? { mode: s.mode, day: s.day, wolves: s.wolves.length, fires: s.fires.length, tents: s.tents.length, hp: Math.round(s.player.health), hunger: Math.round(s.player.hunger) } : null;
  });
  console.log('SHOT', shot, JSON.stringify(state));
} else {
  await page.goto(`http://emberwild.test/index.html?seed=1`);
  await page.waitForTimeout(1200);
  // Title screen visible?
  const titleVisible = await page.evaluate(() => getComputedStyle(document.getElementById('title-screen')).display !== 'none');
  console.log('title visible:', titleVisible);
  // Start the game.
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  const mode = await page.evaluate(() => window.__emberwild.state.mode);
  console.log('mode after Space:', mode);
  // Walk around and gather: hold D + E for a few seconds.
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(1500);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(2500);
  await page.keyboard.up('KeyE');
  // Swing.
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  // Open crafting.
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(400);
  const craftOpen = await page.evaluate(() => getComputedStyle(document.getElementById('craft-panel')).display !== 'none');
  console.log('craft panel open:', craftOpen);
  await page.screenshot({ path: '/tmp/playtest.png' });
  const snap = await page.evaluate(() => {
    const s = window.__emberwild.state;
    return { mode: s.mode, day: s.day, timeOfDay: +s.timeOfDay.toFixed(2), hp: Math.round(s.player.health), hunger: Math.round(s.player.hunger), stamina: Math.round(s.player.stamina), inv: s.player.inv, wolves: s.wolves.length };
  });
  console.log('state:', JSON.stringify(snap));
  // Fast-forward: jump to night and check wolves spawn.
  await page.evaluate(() => { window.__emberwild.state.timeOfDay = 0.54; });
  await page.waitForTimeout(2500);
  const night = await page.evaluate(() => {
    const s = window.__emberwild.state;
    return { timeOfDay: +s.timeOfDay.toFixed(2), wolves: s.wolves.length };
  });
  console.log('night:', JSON.stringify(night));
}

console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
