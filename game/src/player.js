// Emberwild — the player. Movement, vitals (health / hunger / stamina),
// gathering swings and eating. All numbers come from config.js.
import { CONFIG, ITEMS } from './config.js';
import { nearestNode, collide } from './world.js';

export function createPlayer() {
  return {
    x: CONFIG.WORLD_W / 2,
    y: CONFIG.WORLD_H / 2,
    vx: 0,
    vy: 0,
    face: 1, // 1 = right, -1 = left
    aimX: 1,
    aimY: 0,
    moving: false,
    sprinting: false,
    health: 100,
    hunger: 100,
    stamina: 100,
    inv: { wood: 0, stone: 0, berries: 0, fiber: 0, meat: 0, meal: 0 },
    tools: { axe: false, pickaxe: false, torch: false },
    swingT: 0, // seconds left on the swing animation
    swingCd: 0,
    gatherT: 0, // seconds left on the current gather hit
    gatherTarget: null,
    hurtT: 0, // red flash timer after taking damage
    steps: 0,
  };
}

export function addItem(player, kind, n, log) {
  player.inv[kind] = (player.inv[kind] || 0) + n;
  if (log) log(`+${n} ${ITEMS[kind].name}`);
}

export function hasItems(player, cost) {
  return Object.entries(cost).every(([k, v]) => (player.inv[k] || 0) >= v);
}

export function takeItems(player, cost) {
  for (const [k, v] of Object.entries(cost)) player.inv[k] -= v;
}

// One simulation step. `input` is {up,down,left,right,sprint,attack,gather,eat},
// `ctx` carries world, isNight, nearFire, nearTent and callbacks.
export function updatePlayer(player, input, dt, ctx) {
  const { world, isNight, nearFire, nearTent } = ctx;

  // --- movement -------------------------------------------------------------
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    player.face = mx < 0 ? -1 : mx > 0 ? 1 : player.face;
    player.aimX = mx;
    player.aimY = my;
  }
  player.sprinting = !!input.sprint && player.stamina > 1 && player.moving;
  const speed = CONFIG.PLAYER_SPEED * (player.sprinting ? CONFIG.PLAYER_SPRINT_MULT : 1);
  player.x += mx * speed * dt;
  player.y += my * speed * dt;
  const fixed = collide(world, player.x, player.y, CONFIG.PLAYER_RADIUS);
  player.x = fixed.x;
  player.y = fixed.y;
  if (player.moving) player.steps += dt * (player.sprinting ? 11 : 7);

  // --- vitals ---------------------------------------------------------------
  player.hunger -= (isNight ? CONFIG.HUNGER_DRAIN_NIGHT : CONFIG.HUNGER_DRAIN_DAY) * dt;
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= 2.5 * dt; // starving hurts
  }
  if (player.sprinting) player.stamina -= CONFIG.STAMINA_DRAIN_SPRINT * dt;
  else player.stamina = Math.min(100, player.stamina + CONFIG.STAMINA_REGEN * dt);
  player.stamina = Math.max(0, player.stamina);

  if (nearTent) player.health = Math.min(100, player.health + CONFIG.HEALTH_REGEN_TENT * dt);
  else if (nearFire) player.health = Math.min(100, player.health + CONFIG.HEALTH_REGEN_FIRE * dt);

  // Cold night air, away from fire and torch, bites.
  if (isNight && !nearFire && !player.tools.torch) {
    player.health -= CONFIG.COLD_DRAIN_NIGHT * dt;
  }

  // --- timers ---------------------------------------------------------------
  player.swingT = Math.max(0, player.swingT - dt);
  player.swingCd = Math.max(0, player.swingCd - dt);
  player.hurtT = Math.max(0, player.hurtT - dt);

  // --- gathering ------------------------------------------------------------
  if (input.gather && !player.gatherTarget) {
    const node = nearestNode(world, player.x, player.y, 74);
    if (node) {
      player.gatherTarget = node;
      player.gatherT = gatherSeconds(player, node);
    }
  }
  if (player.gatherTarget) {
    const node = player.gatherTarget;
    const d = Math.hypot(node.x - player.x, node.y - player.y);
    if (node.hits <= 0 || d > 96) {
      // Walk away to stop; releasing E does not cancel a started chop.
      player.gatherTarget = null;
    } else {
      player.gatherT -= dt;
      player.aimX = (node.x - player.x) / (d || 1);
      player.aimY = (node.y - player.y) / (d || 1);
      if (player.gatherT <= 0) {
        node.hits -= 1;
        player.stamina = Math.max(0, player.stamina - CONFIG.STAMINA_DRAIN_ACTION);
        ctx.onGatherHit(node);
        if (node.hits <= 0) {
          const yields = CONFIG.GATHER[node.kind].yield;
          for (const [k, v] of Object.entries(yields)) addItem(player, k, v, ctx.log);
          ctx.onNodeCleared(node, yields);
          player.gatherTarget = null;
        } else {
          player.gatherT = gatherSeconds(player, node);
        }
      }
    }
  }

  // --- eating ---------------------------------------------------------------
  if (input.eat) {
    if ((player.inv.meal || 0) > 0) {
      player.inv.meal -= 1;
      player.hunger = Math.min(100, player.hunger + CONFIG.COOKED_HUNGER);
      ctx.log('Ate a cooked meal (+38 hunger)');
      ctx.sfx('eat');
    } else if ((player.inv.berries || 0) > 0) {
      player.inv.berries -= 1;
      player.hunger = Math.min(100, player.hunger + CONFIG.BERRY_HUNGER);
      ctx.log('Ate berries (+12 hunger)');
      ctx.sfx('eat');
    } else if ((player.inv.meat || 0) > 0) {
      player.inv.meat -= 1;
      player.hunger = Math.min(100, player.hunger + CONFIG.MEAT_HUNGER);
      ctx.log('Ate wolf meat (+26 hunger)');
      ctx.sfx('eat');
    }
  }

  player.health = Math.max(0, Math.min(100, player.health));
  return player.health <= 0;
}

export function gatherSeconds(player, node) {
  let s = CONFIG.GATHER[node.kind].seconds;
  if (node.kind === 'tree' && player.tools.axe) s *= 0.5;
  if (node.kind === 'rock' && player.tools.pickaxe) s *= 0.5;
  return s;
}

export function damagePlayer(player, amount) {
  player.health = Math.max(0, player.health - amount);
  player.hurtT = 0.45;
  return player.health <= 0;
}
