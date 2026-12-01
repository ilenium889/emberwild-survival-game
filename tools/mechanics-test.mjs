// Focused mechanics check: gather, swing, craft, eat, sleep, game over.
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

// 1. Teleport next to a tree and gather.
const g1 = await page.evaluate(() => {
  const s = window.__emberwild.state;
  const tree = s.world.nodes.find((n) => n.kind === 'tree' && n.hits > 0);
  s.player.x = tree.x - 50; s.player.y = tree.y;
  return { tree: tree.id };
});
await page.keyboard.down('KeyE');
await page.waitForTimeout(4000);
await page.keyboard.up('KeyE');
const g2 = await page.evaluate(() => {
  const s = window.__emberwild.state;
  return { wood: s.player.inv.wood, gathered: s.gathered };
});
console.log('GATHER tree->', JSON.stringify(g1), JSON.stringify(g2));

// 2. Spawn a wolf next to the player and swing at it.
const c1 = await page.evaluate(() => {
  const s = window.__emberwild.state;
  const { createWolf } = window.__emberwild;
  s.wolves.push({ x: s.player.x + 40, y: s.player.y, hp: 50, maxHp: 50, biteCd: 0, state: 'chase', stateT: 0, dirX: -1, dirY: 0, anim: 0, flash: 0 });
  return { wolves: s.wolves.length };
});
await page.keyboard.press('Space');
await page.waitForTimeout(600);
const c2 = await page.evaluate(() => {
  const s = window.__emberwild.state;
  return { wolves: s.wolves.length, hp: s.wolves[0]?.hp, kills: s.kills, meat: s.player.inv.meat };
});
console.log('COMBAT', JSON.stringify(c1), JSON.stringify(c2));

// 3. Give items, craft campfire + axe via the bench.
const cr = await page.evaluate(() => {
  const s = window.__emberwild.state;
  s.player.inv.wood = 20; s.player.inv.stone = 10; s.player.inv.fiber = 10; s.player.inv.berries = 6;
  return 'stocked';
});
await page.keyboard.press('KeyC');
await page.waitForTimeout(300);
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button[data-recipe]')].find((b) => b.dataset.recipe === 'campfire');
  btn.click();
});
await page.waitForTimeout(300);
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button[data-recipe]')].find((b) => b.dataset.recipe === 'axe');
  btn.click();
});
await page.waitForTimeout(300);
const cr2 = await page.evaluate(() => {
  const s = window.__emberwild.state;
  return { fires: s.fires.length, axe: s.player.tools.axe, crafted: s.crafted, wood: s.player.inv.wood };
});
console.log('CRAFT', cr, JSON.stringify(cr2));

// 4. Eat berries.
await page.evaluate(() => { window.__emberwild.state.player.hunger = 50; });
await page.keyboard.press('KeyQ');
await page.waitForTimeout(300);
const e1 = await page.evaluate(() => ({ hunger: Math.round(window.__emberwild.state.player.hunger), berries: window.__emberwild.state.player.inv.berries }));
console.log('EAT', JSON.stringify(e1));

// 5. Force game over.
await page.evaluate(() => { window.__emberwild.state.player.health = 1; });
await page.keyboard.press('Space'); // swing harmless
await page.evaluate(() => {
  const s = window.__emberwild.state;
  s.player.health = 0;
});
await page.waitForTimeout(800);
const over = await page.evaluate(() => ({
  mode: window.__emberwild.state.mode,
  overVisible: getComputedStyle(document.getElementById('over-screen')).display,
}));
console.log('GAMEOVER', JSON.stringify(over));
// 6. Restart with R.
await page.keyboard.press('KeyR');
await page.waitForTimeout(500);
const re = await page.evaluate(() => ({ mode: window.__emberwild.state.mode, hp: Math.round(window.__emberwild.state.player.health), day: window.__emberwild.state.day }));
console.log('RESTART', JSON.stringify(re));

console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
