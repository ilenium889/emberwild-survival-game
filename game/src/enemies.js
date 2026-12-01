// Emberwild — wolves. They slip out of the dark at night, circle the fire,
// chase the player, and bite. They keep away from lit campfires, and a
// swung axe sends them reeling. Killed wolves drop meat.
import { CONFIG } from './config.js';
import { collide } from './world.js';

export function createWolf(x, y, day) {
  return {
    x, y,
    hp: CONFIG.WOLF_HP + (day - 1) * 8,
    maxHp: CONFIG.WOLF_HP + (day - 1) * 8,
    biteCd: 0,
    state: 'stalk', // stalk | chase | flee
    stateT: 0,
    dirX: 1,
    dirY: 0,
    anim: Math.random() * 10,
    flash: 0,
  };
}

// How many wolves the night should hold. Night 1 is gentle; it grows.
export function wolvesForNight(day) {
  return Math.min(2 + day, 7);
}

export function updateWolves(wolves, player, dt, ctx) {
  const { world, fires, isNight } = ctx;
  const speed = isNight ? CONFIG.WOLF_SPEED_NIGHT : CONFIG.WOLF_SPEED;
  for (const w of wolves) {
    w.anim += dt * 6;
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.flash = Math.max(0, w.flash - dt);
    w.stateT -= dt;

    const dPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    // Firelight pushes wolves back: they will not cross a lit fire's glow.
    let nearFire = false;
    for (const f of fires) {
      if (f.lit && Math.hypot(f.x - w.x, f.y - w.y) < CONFIG.FIRE_RADIUS * 0.8) {
        nearFire = true;
        break;
      }
    }

    if (w.state === 'flee') {
      if (w.stateT <= 0) w.state = 'stalk';
    } else if (nearFire) {
      // Circle the fire's edge, looking for a gap.
      const f = fires[0];
      const a = Math.atan2(w.y - f.y, w.x - f.x) + dt * 0.55;
      const r = CONFIG.FIRE_RADIUS * 0.85;
      w.x = f.x + Math.cos(a) * r;
      w.y = f.y + Math.sin(a) * r;
      w.dirX = Math.cos(a + Math.PI / 2);
      w.dirY = Math.sin(a + Math.PI / 2);
      continue;
    } else if (dPlayer < CONFIG.WOLF_SIGHT) {
      w.state = 'chase';
    }

    if (w.state === 'chase') {
      const dx = (player.x - w.x) / (dPlayer || 1);
      const dy = (player.y - w.y) / (dPlayer || 1);
      w.dirX = dx;
      w.dirY = dy;
      w.x += dx * speed * dt;
      w.y += dy * speed * dt;
      if (dPlayer < CONFIG.WOLF_ATTACK_RANGE && w.biteCd <= 0) {
        w.biteCd = CONFIG.WOLF_BITE_COOLDOWN;
        ctx.onWolfBite(w, CONFIG.WOLF_BITE);
      }
    } else {
      // Stalk: drift slowly toward the player, pausing between moves.
      if (w.stateT <= 0) {
        w.stateT = 0.8 + Math.random() * 1.2;
        w.dirX = (player.x - w.x) / (dPlayer || 1);
        w.dirY = (player.y - w.y) / (dPlayer || 1);
      }
      w.x += w.dirX * speed * 0.25 * dt;
      w.y += w.dirY * speed * 0.25 * dt;
    }
    const fixed = collide(world, w.x, w.y, 14);
    w.x = fixed.x;
    w.y = fixed.y;
  }
}

// The player's axe swing. Hits every wolf inside range and arc; returns kills.
export function swingAt(wolves, px, py, aimX, aimY) {
  let hits = 0;
  let kills = 0;
  for (const w of wolves) {
    const dx = w.x - px;
    const dy = w.y - py;
    const d = Math.hypot(dx, dy);
    if (d > CONFIG.SWING_RANGE + 14) continue;
    const ang = Math.atan2(dy, dx) - Math.atan2(aimY, aimX);
    const wrapped = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(wrapped) > CONFIG.SWING_ARC / 2 + 0.35) continue;
    w.hp -= CONFIG.SWING_DAMAGE;
    w.flash = 0.18;
    hits += 1;
    // Knockback + fear: the wolf breaks off and flees a short way.
    w.x += (dx / (d || 1)) * 26;
    w.y += (dy / (d || 1)) * 26;
    w.state = 'flee';
    w.stateT = 1.4;
    if (w.hp <= 0) kills += 1;
  }
  return { hits, kills };
}
