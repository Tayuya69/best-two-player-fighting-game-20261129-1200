// Ember Clash — shared tuning numbers for the Twin Forge Duel.
// One place holds every number the fighters, the stage and the shots agree on,
// so a balance change never needs hunting through the other files.

export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 600;
export const STAGE = { left: 90, right: 1190 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;
export const GRAVITY = 2400;
export const WALK_SPEED = 260;
export const JUMP_SPEED = 820;

// A seeded generator, so the staged screenshots always draw the same frame.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Move table: reach in pixels from the fighter's front edge, damage, and the
// frame counts that make each move feel different (startup / active / recover).
export const MOVES = {
  light: { range: 78, damage: 6, startup: 6, active: 4, recover: 10, knockback: 60, hitstop: 3, spark: 'small' },
  heavy: { range: 104, damage: 13, startup: 14, active: 5, recover: 20, knockback: 220, hitstop: 6, spark: 'big' },
  special: { range: 0, damage: 10, startup: 18, active: 2, recover: 26, knockback: 140, hitstop: 5, spark: 'burst', cooldown: 150, projectileSpeed: 620 },
};

export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Ember Smith',
    color: '#e8542f',
    dark: '#8f2a12',
    glow: '#ffb347',
    height: 168,
    width: 62,
    speed: 250,
    weapon: 'hammer',
  },
  nyx: {
    id: 'nyx',
    name: 'NYX',
    title: 'Gale Dancer',
    color: '#2fd4c4',
    dark: '#0f5f66',
    glow: '#b8fff4',
    height: 152,
    width: 52,
    speed: 285,
    weapon: 'blades',
  },
};
