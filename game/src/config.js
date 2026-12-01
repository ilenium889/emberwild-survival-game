// Emberwild — game tuning. One place for every number the game balances on:
// world size, day length, drain rates, gather yields and crafting costs.
export const CONFIG = {
  // World: a single hand-made-feeling clearing, 2400 x 1800 px, camera follows you.
  WORLD_W: 2400,
  WORLD_H: 1800,

  // One full day lasts 110 seconds: 60 s of daylight, 50 s of night.
  DAY_LENGTH: 110,
  DAY_FRACTION: 0.55, // timeOfDay < this is day, the rest is night

  // Player
  PLAYER_SPEED: 205, // px per second on foot
  PLAYER_SPRINT_MULT: 1.55,
  PLAYER_RADIUS: 16,

  // Vitals drain (per second)
  HUNGER_DRAIN_DAY: 0.55,
  HUNGER_DRAIN_NIGHT: 0.8,
  STAMINA_DRAIN_SPRINT: 22,
  STAMINA_DRAIN_ACTION: 6,
  STAMINA_REGEN: 13,
  HEALTH_REGEN_FIRE: 2.2, // per second while resting by a lit campfire
  HEALTH_REGEN_TENT: 4.0, // per second while sleeping in a tent
  COLD_DRAIN_NIGHT: 1.6, // health per second at night, away from fire and torch

  // Gathering: hits needed, yield per node, seconds per hit (axe/pickaxe halve it)
  GATHER: {
    tree: { hits: 3, yield: { wood: 3 }, seconds: 0.7 },
    rock: { hits: 4, yield: { stone: 3 }, seconds: 0.8 },
    bush: { hits: 2, yield: { berries: 3 }, seconds: 0.55 },
    grass: { hits: 2, yield: { fiber: 2 }, seconds: 0.5 },
  },

  // Wolves
  WOLF_SPEED: 132,
  WOLF_SPEED_NIGHT: 152,
  WOLF_HP: 50,
  WOLF_BITE: 9,
  WOLF_BITE_COOLDOWN: 1.1,
  WOLF_ATTACK_RANGE: 34,
  WOLF_SIGHT: 430,
  WOLF_MEAT_DROP: 2,

  // Combat
  SWING_RANGE: 58,
  SWING_ARC: 1.9, // radians, centred on aim direction
  SWING_DAMAGE: 25,
  SWING_COOLDOWN: 0.42,

  // Campfire light (px radius) and lifetime
  FIRE_RADIUS: 230,
  TORCH_RADIUS: 150,
  LANTERN_RADIUS: 120,

  // Food
  BERRY_HUNGER: 12,
  COOKED_HUNGER: 38,
  MEAT_HUNGER: 26,
};

// Crafting recipes. id, display name, cost, what it gives, one-line help.
export const RECIPES = [
  {
    id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 },
    gives: 'A lit fire: light, warmth, cooks food, wolves keep away.',
    key: '1',
  },
  {
    id: 'torch', name: 'Torch', cost: { wood: 1, fiber: 1 },
    gives: 'Carried light. +radius at night, keeps the cold off.',
    key: '2',
  },
  {
    id: 'axe', name: 'Wooden Axe', cost: { wood: 3, fiber: 1 },
    gives: 'Chop trees twice as fast. One per player.',
    key: '3',
  },
  {
    id: 'pickaxe', name: 'Stone Pickaxe', cost: { stone: 3, wood: 2 },
    gives: 'Mine rocks twice as fast. One per player.',
    key: '4',
  },
  {
    id: 'tent', name: 'Hide Tent', cost: { wood: 8, fiber: 4 },
    gives: 'Sleep in it to heal and skip to dawn.',
    key: '5',
  },
  {
    id: 'meal', name: 'Cooked Berries', cost: { berries: 2 },
    gives: 'Cooked at a campfire. Restores 38 hunger. Needs a lit fire nearby.',
    key: '6',
  },
];

// Item display names and colours, shared by HUD, crafting panel and toasts.
export const ITEMS = {
  wood: { name: 'Wood', color: '#b07a3f' },
  stone: { name: 'Stone', color: '#9aa3ad' },
  berries: { name: 'Berries', color: '#e0526e' },
  fiber: { name: 'Fiber', color: '#c9b458' },
  meat: { name: 'Wolf Meat', color: '#c96a4a' },
  meal: { name: 'Cooked Meal', color: '#f2a541' },
};
