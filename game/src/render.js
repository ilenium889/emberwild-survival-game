// Emberwild — every pixel on the canvas. The world, its trees and stones,
// the campfire's glow, the wolves and the ranger, and the day-night light:
// daylight is a warm tint, night is a dark veil with holes of lantern light
// cut out of it. The HUD itself lives in the page (index.html), not here.
import { CONFIG } from './config.js';
import { gatherSeconds } from './player.js';

const VIEW_W = 1280;
const VIEW_H = 800;

// Sky tints across the day: [timeOfDay, sky rgba, darkness 0..1].
// timeOfDay 0 = dawn, 0.55 = dusk, 1 = deep night.
function skyAt(t) {
  if (t < 0.08) return { tint: 'rgba(255, 170, 90, 0.10)', dark: 0.12 };
  if (t < 0.45) return { tint: 'rgba(255, 244, 200, 0.05)', dark: 0.0 };
  if (t < 0.55) return { tint: 'rgba(255, 120, 60, 0.16)', dark: 0.10 };
  if (t < 0.7) return { tint: 'rgba(40, 60, 140, 0.20)', dark: 0.42 };
  if (t < 0.9) return { tint: 'rgba(10, 16, 48, 0.30)', dark: 0.62 };
  return { tint: 'rgba(6, 10, 32, 0.34)', dark: 0.72 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  dark.width = VIEW_W;
  dark.height = VIEW_H;
  const dctx = dark.getContext('2d');
  return { canvas, ctx, dark, dctx };
}

function lightHole(dctx, x, y, r, strength) {
  const g = dctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, `rgba(0,0,0,${strength})`);
  g.addColorStop(0.6, `rgba(0,0,0,${strength * 0.55})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  dctx.fillStyle = g;
  dctx.beginPath();
  dctx.arc(x, y, r, 0, Math.PI * 2);
  dctx.fill();
}

export function render(r, state, cam) {
  const { ctx, dark, dctx } = r;
  const { world, player, wolves, fires, tents, particles, timeOfDay, time } = state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // --- ground ---------------------------------------------------------------
  ctx.fillStyle = '#5d8a48';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown checker patches so the ground reads as terrain, not a flat fill.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  const tile = 120;
  const ox = -((cam.x % tile) + tile) % tile;
  const oy = -((cam.y % tile) + tile) % tile;
  for (let x = ox; x < VIEW_W; x += tile) {
    for (let y = oy; y < VIEW_H; y += tile) {
      if (((x - ox) / tile + (y - oy) / tile) % 2 === 0) ctx.fillRect(x, y, tile, tile);
    }
  }
  // World edge: a dark treeline border.
  ctx.strokeStyle = '#2c4a26';
  ctx.lineWidth = 10;
  ctx.strokeRect(-cam.x - 5, -cam.y - 5, 2400 + 10, 1800 + 10);

  const sx = (x) => x - cam.x;
  const sy = (y) => y - cam.y;

  // --- pond -----------------------------------------------------------------
  const pond = world.pond;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath();
  ctx.ellipse(sx(pond.x), sy(pond.y), pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(sx(pond.x - 40), sy(pond.y - 30), pond.rx * 0.55, pond.ry * 0.35, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5f7d';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Stillwater Pond', sx(pond.x) - 52, sy(pond.y) + 6);

  // --- grass tufts ------------------------------------------------------------
  ctx.strokeStyle = '#4c7a3a';
  ctx.lineWidth = 2;
  for (const t of world.tufts) {
    const x = sx(t.x);
    const y = sy(t.y);
    if (x < -20 || x > VIEW_W + 20 || y < -20 || y > VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4 * t.s, y - 10 * t.s);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5 * t.s, y - 12 * t.s);
    ctx.stroke();
  }

  // --- tents ------------------------------------------------------------------
  for (const t of tents) {
    const x = sx(t.x);
    const y = sy(t.y);
    ctx.fillStyle = '#8a6b42';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16);
    ctx.lineTo(x, y - 26);
    ctx.lineTo(x + 34, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e4630';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 16);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x + 12, y + 16);
    ctx.closePath();
    ctx.fill();
  }

  // --- campfires --------------------------------------------------------------
  for (const f of fires) {
    const x = sx(f.x);
    const y = sy(f.y);
    // Stone ring.
    ctx.fillStyle = '#8d9299';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs + flame, flickering with time.
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 6);
    ctx.lineTo(x + 12, y - 4);
    ctx.moveTo(x + 12, y + 6);
    ctx.lineTo(x - 12, y - 4);
    ctx.stroke();
    const fl = 1 + Math.sin(time * 9 + f.x) * 0.18;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * fl);
    ctx.quadraticCurveTo(x + 12, y - 6, x + 7, y + 4);
    ctx.quadraticCurveTo(x, y + 10, x - 7, y + 4);
    ctx.quadraticCurveTo(x - 12, y - 6, x, y - 26 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(x, y - 15 * fl);
    ctx.quadraticCurveTo(x + 7, y - 2, x + 4, y + 4);
    ctx.quadraticCurveTo(x, y + 8, x - 4, y + 4);
    ctx.quadraticCurveTo(x - 7, y - 2, x, y - 15 * fl);
    ctx.fill();
    // Warm glow on the ground.
    const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
    g.addColorStop(0, 'rgba(255,170,60,0.30)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 90, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- resource nodes (sorted by y so nearer ones draw over farther ones) ----
  const nodes = world.nodes.filter((n) => n.hits > 0).sort((a, b) => a.y - b.y);
  for (const n of nodes) {
    const x = sx(n.x);
    const y = sy(n.y);
    if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
    const dmg = 1 - n.hits / n.maxHits;
    if (n.kind === 'tree') drawTree(ctx, x, y, n, dmg, time);
    else if (n.kind === 'rock') drawRock(ctx, x, y, n, dmg);
    else if (n.kind === 'bush') drawBush(ctx, x, y, n, dmg);
    else drawGrassNode(ctx, x, y, n, dmg);
    // Damage cracks as a node is worked down.
    if (dmg > 0.34) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 8);
      ctx.lineTo(x + 2, y + 2);
      ctx.lineTo(x - 3, y + 10);
      ctx.stroke();
    }
  }

  // --- wolves -----------------------------------------------------------------
  for (const w of wolves) drawWolf(ctx, sx(w.x), sy(w.y), w, time);

  // --- player -----------------------------------------------------------------
  drawPlayer(ctx, sx(player.x), sy(player.y), player, time);

  // --- floating pickup texts ----------------------------------------------------
  ctx.textAlign = 'center';
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillStyle = p.color || '#ffffff';
    ctx.fillText(p.text, sx(p.x), sy(p.y) - (1 - p.life / p.max) * 34);
  }
  ctx.globalAlpha = 1;

  // --- day / night light ---------------------------------------------------------
  const sky = skyAt(timeOfDay);
  ctx.fillStyle = sky.tint;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (sky.dark > 0.01) {
    dctx.clearRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = `rgba(4, 7, 24, ${sky.dark})`;
    dctx.fillRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'destination-out';
    // Lantern light around the player, always.
    lightHole(dctx, sx(player.x), sy(player.y), CONFIG.LANTERN_RADIUS, 0.92);
    if (player.tools.torch) lightHole(dctx, sx(player.x), sy(player.y), CONFIG.TORCH_RADIUS, 0.95);
    for (const f of fires) {
      if (f.lit) lightHole(dctx, sx(f.x), sy(f.y), CONFIG.FIRE_RADIUS, 0.96);
    }
    ctx.drawImage(dark, 0, 0);
  }

  // Hurt vignette.
  if (player.hurtT > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${player.hurtT * 0.45})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawTree(ctx, x, y, n, dmg, time) {
  const sway = Math.sin(time * 1.2 + n.sway) * 2;
  // Trunk.
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(x - 4, y - 8, 8, 26);
  // Canopy: three stacked triangles, greener when healthy.
  const green = dmg > 0.5 ? '#5c7a35' : '#3f7a2e';
  const green2 = dmg > 0.5 ? '#4c6a2c' : '#2f5c22';
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.moveTo(x + sway, y - 52);
  ctx.lineTo(x - 22, y - 10);
  ctx.lineTo(x + 22, y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = green2;
  ctx.beginPath();
  ctx.moveTo(x + sway, y - 38);
  ctx.lineTo(x - 17, y - 2);
  ctx.lineTo(x + 17, y - 2);
  ctx.closePath();
  ctx.fill();
  // Apples on a healthy oak.
  if (n.tint > 0.6 && dmg < 0.5) {
    ctx.fillStyle = '#e0526e';
    ctx.beginPath();
    ctx.arc(x - 9, y - 22, 3, 0, Math.PI * 2);
    ctx.arc(x + 10, y - 16, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, x, y, n, dmg) {
  ctx.fillStyle = dmg > 0.5 ? '#7d838c' : '#9aa3ad';
  ctx.beginPath();
  ctx.moveTo(x - n.r, y + n.r * 0.5);
  ctx.lineTo(x - n.r * 0.6, y - n.r * 0.8);
  ctx.lineTo(x + n.r * 0.5, y - n.r);
  ctx.lineTo(x + n.r, y + n.r * 0.3);
  ctx.lineTo(x + n.r * 0.6, y + n.r * 0.6);
  ctx.lineTo(x - n.r * 0.7, y + n.r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - n.r * 0.6, y - n.r * 0.8);
  ctx.lineTo(x + n.r * 0.5, y - n.r);
  ctx.lineTo(x + n.r * 0.2, y - n.r * 0.4);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, x, y, n, dmg) {
  ctx.fillStyle = dmg > 0.5 ? '#4c6a2c' : '#2f6b2f';
  for (const [dx, dy, r] of [[-10, 2, 10], [8, 0, 11], [0, -8, 12], [-2, 6, 9]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dmg < 0.5) {
    ctx.fillStyle = '#e0526e';
    for (const [dx, dy] of [[-8, -4], [6, -8], [0, 2], [10, 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrassNode(ctx, x, y, n, dmg) {
  ctx.strokeStyle = dmg > 0.5 ? '#8a9a3a' : '#c9b458';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 5, y + 8);
    ctx.quadraticCurveTo(x + i * 6, y - 8, x + i * 8, y - 14);
    ctx.stroke();
  }
}

function drawWolf(ctx, x, y, w, time) {
  const bob = Math.sin(w.anim) * 2;
  const dir = w.dirX >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  ctx.scale(dir, 1);
  // Tail.
  ctx.strokeStyle = '#5a5148';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.quadraticCurveTo(-26, -8 + bob, -24, 2);
  ctx.stroke();
  // Body.
  ctx.fillStyle = w.flash > 0 ? '#d8d8d8' : '#6b6259';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + snout + ears.
  ctx.beginPath();
  ctx.arc(16, -8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#57504a';
  ctx.beginPath();
  ctx.moveTo(22, -12);
  ctx.lineTo(30, -8);
  ctx.lineTo(22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -16);
  ctx.lineTo(13, -24);
  ctx.lineTo(17, -16);
  ctx.closePath();
  ctx.fill();
  // Eye: red at night, amber by day.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(18, -9, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs, mid-stride.
  ctx.strokeStyle = '#57504a';
  ctx.lineWidth = 4;
  const lp = Math.sin(w.anim * 1.6) * 5;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-10 + lp, 16);
  ctx.moveTo(10, 8);
  ctx.lineTo(10 - lp, 16);
  ctx.stroke();
  ctx.restore();
  // HP bar when hurt.
  if (w.hp < w.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 18, y - 34, 36, 5);
    ctx.fillStyle = '#e05252';
    ctx.fillRect(x - 18, y - 34, 36 * (w.hp / w.maxHp), 5);
  }
}

function drawPlayer(ctx, x, y, p, time) {
  const bob = p.moving ? Math.sin(p.steps * 2) * 2 : Math.sin(time * 2) * 0.8;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak (ranger green) + hood.
  ctx.fillStyle = p.hurtT > 0 ? '#c94f4f' : '#3e7a3a';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(13, -8, 12, 14);
  ctx.lineTo(-12, 14);
  ctx.quadraticCurveTo(-13, -8, 0, -20);
  ctx.fill();
  // Face + hood peak.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(p.face * 2, -12, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5c22';
  ctx.beginPath();
  ctx.moveTo(p.face * 2 - 7, -14);
  ctx.lineTo(p.face * 2, -24);
  ctx.lineTo(p.face * 2 + 7, -14);
  ctx.closePath();
  ctx.fill();
  // Lantern in hand, swinging gently.
  const lx = p.face * 14;
  const ly = 2 + Math.sin(time * 2.4) * 1.5;
  ctx.strokeStyle = '#3a2c18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.face * 8, -2);
  ctx.lineTo(lx, ly - 4);
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(lx - 4, ly - 4, 8, 10);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(lx - 2, ly - 2, 4, 6);
  // Axe swing arc.
  if (p.swingT > 0) {
    const prog = 1 - p.swingT / 0.25;
    const a0 = Math.atan2(p.aimY, p.aimX) - 1.1 + prog * 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, a0 - 0.4, a0 + 0.4);
    ctx.stroke();
  }
  // Gather progress ring above the head: smooth across hits.
  if (p.gatherTarget) {
    const node = p.gatherTarget;
    const total = node.maxHits;
    const cleared = total - node.hits;
    const hitProg = 1 - p.gatherT / gatherSeconds(p, node);
    const frac = Math.min(1, Math.max(0, (cleared + hitProg) / total));
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -30, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(0, -30, 9, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
