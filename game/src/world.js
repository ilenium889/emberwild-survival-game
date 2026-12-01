// Emberwild — the clearing. One seeded pass scatters resource nodes, a pond
// and decorative tufts across the world, and answers "what is near (x, y)?"
// for gathering, collision and the camera. Nothing here touches the network.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

// Node kinds the player can gather from. `amount` is hits left.
const NODE_DEFS = [
  { kind: 'tree', count: 46, minR: 14, maxR: 20 },
  { kind: 'rock', count: 26, minR: 13, maxR: 19 },
  { kind: 'bush', count: 22, minR: 12, maxR: 16 },
  { kind: 'grass', count: 30, minR: 10, maxR: 14 },
];

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const nodes = [];
  const margin = 90;
  let id = 0;
  for (const def of NODE_DEFS) {
    for (let i = 0; i < def.count; i++) {
      const x = range(rand, margin, CONFIG.WORLD_W - margin);
      const y = range(rand, margin, CONFIG.WORLD_H - margin);
      // Keep the spawn clearing and the pond clear of nodes.
      if (Math.hypot(x - CONFIG.WORLD_W / 2, y - CONFIG.WORLD_H / 2) < 190) continue;
      if (Math.hypot(x - 480, y - 420) < 190) continue;
      nodes.push({
        id: id++,
        kind: def.kind,
        x,
        y,
        r: range(rand, def.minR, def.maxR),
        hits: CONFIG.GATHER[def.kind].hits,
        maxHits: CONFIG.GATHER[def.kind].hits,
        sway: rand() * Math.PI * 2,
        tint: rand(),
      });
    }
  }
  // Decorative grass tufts (no collision, no gathering).
  const tufts = [];
  for (let i = 0; i < 260; i++) {
    tufts.push({
      x: range(rand, 20, CONFIG.WORLD_W - 20),
      y: range(rand, 20, CONFIG.WORLD_H - 20),
      s: range(rand, 0.6, 1.4),
      a: rand() * Math.PI,
    });
  }
  // A still pond in the north-west, drawn as water, blocks walking.
  const pond = { x: 480, y: 420, rx: 190, ry: 130 };
  return { seed, nodes, tufts, pond, time: 0 };
}

// Nearest gatherable node within `reach` of (x, y), or null.
export function nearestNode(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const n of world.nodes) {
    if (n.hits <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y) - n.r;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

// Is (x, y) inside the pond (water blocks movement)?
export function inPond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

// Push a circle out of solid nodes and the pond; returns corrected position.
export function collide(world, x, y, r) {
  for (const n of world.nodes) {
    if (n.hits <= 0 || (n.kind !== 'tree' && n.kind !== 'rock')) continue;
    const dx = x - n.x;
    const dy = y - n.y;
    const d = Math.hypot(dx, dy);
    const min = r + n.r * 0.55;
    if (d > 0.01 && d < min) {
      x = n.x + (dx / d) * min;
      y = n.y + (dy / d) * min;
    }
  }
  if (inPond(world, x, y)) {
    // Push out along the pond's edge normal.
    const dx = (x - world.pond.x) / world.pond.rx;
    const dy = (y - world.pond.y) / world.pond.ry;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    x = world.pond.x + nx * (world.pond.rx + r);
    y = world.pond.y + ny * (world.pond.ry + r);
  }
  x = Math.max(24, Math.min(CONFIG.WORLD_W - 24, x));
  y = Math.max(24, Math.min(CONFIG.WORLD_H - 24, y));
  return { x, y };
}
