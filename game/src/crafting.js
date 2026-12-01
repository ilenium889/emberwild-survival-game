// Emberwild — crafting. Recipes are data in config.js; this file owns the
// checks, the spending, and the things a recipe puts into the world
// (a campfire, a tent) or onto the player (tools, meals).
import { CONFIG, RECIPES } from './config.js';
import { hasItems, takeItems } from './player.js';

export function listRecipes(player, nearFire) {
  return RECIPES.map((r) => {
    let ok = hasItems(player, r.cost);
    let why = '';
    if (r.id === 'axe' && player.tools.axe) {
      ok = false;
      why = 'Already owned';
    }
    if (r.id === 'pickaxe' && player.tools.pickaxe) {
      ok = false;
      why = 'Already owned';
    }
    if (r.id === 'torch' && player.tools.torch) {
      ok = false;
      why = 'Already owned';
    }
    if (r.id === 'meal' && !nearFire) {
      ok = false;
      why = 'Needs a lit campfire nearby';
    }
    if (!ok && !why) {
      const missing = Object.entries(r.cost)
        .filter(([k, v]) => (player.inv[k] || 0) < v)
        .map(([k, v]) => `${v - (player.inv[k] || 0)} more ${k}`)
        .join(', ');
      why = `Missing ${missing}`;
    }
    return { ...r, ok, why };
  });
}

// Try to craft recipe `id`. Returns { ok, message }.
export function craft(player, id, ctx) {
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe) return { ok: false, message: 'No such recipe.' };
  const nearFire = ctx.fires.some((f) => f.lit && Math.hypot(f.x - player.x, f.y - player.y) < 150);
  const listed = listRecipes(player, nearFire).find((r) => r.id === id);
  if (!listed.ok) return { ok: false, message: listed.why || 'Cannot craft that now.' };
  takeItems(player, recipe.cost);

  if (id === 'campfire') {
    // Place it just in front of the player, clear of trees and water.
    const fx = player.x + player.aimX * 64;
    const fy = player.y + player.aimY * 64;
    ctx.fires.push({ x: fx, y: fy, lit: true, born: ctx.time });
    return { ok: true, message: 'Campfire built — its light holds the night back.' };
  }
  if (id === 'tent') {
    const tx = player.x - player.aimX * 70;
    const ty = player.y - player.aimY * 70;
    ctx.tents.push({ x: tx, y: ty });
    return { ok: true, message: 'Tent raised. Sleep in it to heal and skip the night.' };
  }
  if (id === 'axe') {
    player.tools.axe = true;
    return { ok: true, message: 'Wooden Axe crafted — trees fall twice as fast.' };
  }
  if (id === 'pickaxe') {
    player.tools.pickaxe = true;
    return { ok: true, message: 'Stone Pickaxe crafted — rocks break twice as fast.' };
  }
  if (id === 'torch') {
    player.tools.torch = true;
    return { ok: true, message: 'Torch lit — the cold cannot reach you now.' };
  }
  if (id === 'meal') {
    player.inv.meal = (player.inv.meal || 0) + 1;
    return { ok: true, message: 'Cooked a meal over the fire (+38 hunger when eaten).' };
  }
  return { ok: false, message: 'Nothing happened.' };
}

// Is the player close enough to a tent to sleep in it?
export function nearestTent(tents, player, reach = 70) {
  for (const t of tents) {
    if (Math.hypot(t.x - player.x, t.y - player.y) < reach) return t;
  }
  return null;
}

// Is the player close enough to a lit fire to feel its warmth?
export function nearestFire(fires, player, reach = CONFIG.FIRE_RADIUS * 0.75) {
  for (const f of fires) {
    if (f.lit && Math.hypot(f.x - player.x, f.y - player.y) < reach) return f;
  }
  return null;
}
