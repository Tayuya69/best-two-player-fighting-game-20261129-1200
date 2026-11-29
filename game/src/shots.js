// Ember Clash — staged screenshot scenes. Each scene plays the real rules
// forward from a fresh match with scripted intents (no hand-placed pixels),
// so every screenshot is a frame the game itself produced. The same seed
// always gives the same frame.

import { STEP } from './config.js';
import { PHASE } from './world.js';

const MAX_STEPS = 60 * 180;

function blank() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
}

// Walk toward the foe; when close, swing. `attack` picks the move to throw.
function duelIntent(me, foe, attack) {
  const intent = blank();
  const gap = Math.abs(me.centreX - foe.centreX) - (me.width / 2 + foe.width / 2);
  if (gap > 70) {
    if (me.centreX < foe.centreX) intent.right = true;
    else intent.left = true;
  } else if (!me.busy) {
    intent[attack] = true;
  }
  return intent;
}

function idleIntent() {
  return blank();
}

function stepWorld(world, i1, i2, steps) {
  for (let i = 0; i < steps; i += 1) world.step(STEP, i1, i2);
}

/**
 * Set `world` to the named scene and return the phase to render.
 * start: the title screen. play: mid-fight, a hit just landed (sparks in the
 * air). special: an ember bolt mid-flight. end: the match decided, winner posing.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'special' && name !== 'end') {
    world.backToTitle();
    return world.phase;
  }

  world.resetMatch();
  world.startMatch();

  if (name === 'play') {
    for (let step = 0; step < MAX_STEPS; step += 1) {
      const i1 = duelIntent(world.p1, world.p2, step % 90 < 45 ? 'light' : 'heavy');
      const i2 = duelIntent(world.p2, world.p1, 'light');
      world.step(STEP, i1, i2);
      if (world.phase === PHASE.FIGHT && world.sparks.length > 0) {
        stepWorld(world, idleIntent(), idleIntent(), 3);
        return world.phase;
      }
      if (world.phase !== PHASE.FIGHT && world.phase !== PHASE.INTRO) break;
    }
    return world.phase;
  }

  if (name === 'special') {
    for (let step = 0; step < MAX_STEPS; step += 1) {
      const gap = Math.abs(world.p1.centreX - world.p2.centreX);
      const i1 = blank();
      if (gap > 320) {
        if (world.p1.centreX < world.p2.centreX) i1.right = true; else i1.left = true;
      } else if (!world.p1.busy) {
        i1.special = true;
      }
      const i2 = duelIntent(world.p2, world.p1, 'light');
      world.step(STEP, i1, i2);
      if (world.projectiles.length > 0) {
        stepWorld(world, idleIntent(), idleIntent(), 14);
        return world.phase;
      }
      if (world.phase !== PHASE.FIGHT && world.phase !== PHASE.INTRO) break;
    }
    return world.phase;
  }

  // end: Nyx never fights back, Bram finishes two rounds — the winner's pose.
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const i1 = duelIntent(world.p1, world.p2, step % 120 < 60 ? 'heavy' : 'light');
    world.step(STEP, i1, idleIntent());
    if (world.phase === PHASE.MATCH_END) {
      stepWorld(world, idleIntent(), idleIntent(), 20);
      return world.phase;
    }
  }
  return world.phase;
}
