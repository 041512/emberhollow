// Emberhollow — original survival game. No library, no network, plain canvas.
// World: a misty hollow valley. One keeper, one campfire, nights full of shadow-wolves.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD = { w: 2100, h: 1500 };
export const DAY_LENGTH = 150; // seconds per full day+night cycle
export const WIN_DAY = 6; // survive through night 5 -> dawn of day 6 wins
export const BEST_KEY = 'emberhollow-best-days';

export const PLAYER = {
  radius: 16, speed: 235, maxHp: 100, maxHunger: 100,
  attackRange: 78, attackArc: 1.9, attackDamage: 26, attackTime: 0.38, attackCd: 0.42,
  gatherRange: 92, gatherTime: 0.85,
};

export const BLUEPRINTS = [
  { id: 'fire',   name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, hp: 120, desc: 'Light + warmth. Wolves keep away. Heals nearby.' },
  { id: 'wall',   name: 'Palisade', key: '2', cost: { wood: 4 },           hp: 90,  desc: 'Blocks wolves. They chew through it.' },
  { id: 'torch',  name: 'Torch',    key: '3', cost: { wood: 2, fiber: 1 }, hp: 60,  desc: 'A small light. Wolves dislike it.' },
  { id: 'spike',  name: 'Spike trap', key: '4', cost: { wood: 3, stone: 2 }, hp: 70, desc: 'Hurts wolves that step on it.' },
  { id: 'shelter',name: 'Shelter',  key: '5', cost: { wood: 8, fiber: 4 }, hp: 160, desc: 'Rest here: slow healing, day and night.' },
  { id: 'moon',   name: 'Moon Lantern', key: '6', cost: { wood: 2, moonpetal: 2 }, hp: 80, desc: 'Blue moonlight. Pushes wolves back.' },
];

export const NODE_YIELD = {
  tree: { wood: 3, fiber: 1 },
  rock: { stone: 3 },
  bush: { berry: 3, fiber: 1 },
  moonflower: { moonpetal: 2, fiber: 1 },
};
