// Emberwild — screenshot scenes. `?shot=day|night|craft|survive&seed=1` poses
// the live game for its screenshots: time of day, inventory, a built fire,
// wolves on screen. These are real renders of the game's own code, never
// composites: the preset only sets state, the loop draws every pixel.
import { CONFIG } from './config.js';
import { createWolf } from './enemies.js';

function give(state, items) {
  for (const [k, v] of Object.entries(items)) state.player.inv[k] = v;
}

function placeWolves(state, n, dist) {
  const { player } = state;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.6;
    const x = player.x + Math.cos(a) * dist;
    const y = player.y + Math.sin(a) * dist * 0.7;
    state.wolves.push(createWolf(x, y, state.day));
  }
}

export function applyShot(state, name) {
  const { player } = state;
  if (name === 'day') {
    // Midday: the ranger chopping a pine, pockets already half full.
    state.timeOfDay = 0.28;
    player.x = state.world.nodes.find((n) => n.kind === 'tree').x - 60;
    player.y = state.world.nodes.find((n) => n.kind === 'tree').y + 30;
    give(state, { wood: 9, stone: 6, berries: 4, fiber: 5 });
    player.health = 96;
    player.hunger = 88;
    const tree = state.world.nodes.find((n) => n.kind === 'tree' && Math.hypot(n.x - player.x, n.y - player.y) < 200);
    if (tree) player.gatherTarget = tree;
  } else if (name === 'night') {
    // Deep night: a lit campfire, the torch in hand, wolves closing in.
    state.timeOfDay = 0.78;
    state.day = 1;
    player.tools.torch = true;
    player.health = 74;
    player.hunger = 61;
    give(state, { wood: 12, stone: 8, berries: 6, fiber: 4, meat: 2 });
    state.fires.push({ x: player.x - 120, y: player.y + 60, lit: true, born: 0 });
    placeWolves(state, 3, 260);
  } else if (name === 'craft') {
    // The crafting bench: a full pack, fire and tent built, menu open.
    state.timeOfDay = 0.32;
    player.tools.axe = true;
    player.tools.torch = true;
    give(state, { wood: 18, stone: 12, berries: 9, fiber: 10, meat: 4, meal: 2 });
    player.health = 100;
    player.hunger = 92;
    state.fires.push({ x: player.x - 140, y: player.y - 40, lit: true, born: 0 });
    state.tents.push({ x: player.x + 150, y: player.y + 70 });
    state.ui.craftOpen = true;
  } else if (name === 'survive') {
    // Dawn of day 2: the night survived, a wolf beaten, meat in the pack.
    state.day = 2;
    state.timeOfDay = 0.06;
    state.kills = 2;
    state.crafted = 3;
    state.gathered = 41;
    player.health = 82;
    player.hunger = 64;
    player.tools.axe = true;
    player.tools.pickaxe = true;
    give(state, { wood: 14, stone: 9, berries: 5, fiber: 6, meat: 4, meal: 1 });
    state.fires.push({ x: player.x - 110, y: player.y + 50, lit: true, born: 0 });
    state.tents.push({ x: player.x + 160, y: player.y - 60 });
    placeWolves(state, 1, 420);
  }
  state.shot = name;
}

export const SHOT_NAMES = ['day', 'night', 'craft', 'survive'];
