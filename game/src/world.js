// Ember Clash — the match itself: two fighters, projectiles, hit sparks,
// the round timer, best-of-3 rounds and the win/K.O. flow. The world owns no
// drawing and no keys; it steps one fixed frame at a time from intents.

import { FIGHTERS, FLOOR_Y, MOVES, ROUND_TIME, ROUNDS_TO_WIN, STAGE, STEP, makeRandom } from './config.js';
import { Fighter, STATE } from './fighters.js';
import { sfx } from './audio.js';

export const PHASE = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};
export const EVENT = { NONE: 0, ROUND_OVER: 1, MATCH_OVER: 2 };

const INTRO_FRAMES = 100; // "ROUND 1 — FIGHT!" beats before control opens
const ROUND_END_FRAMES = 150;

export class World {
  constructor() {
    this.random = makeRandom(20261129);
    this.phase = PHASE.TITLE;
    this.phaseTime = 0;
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.timeAccumulator = 0;
    this.p1 = new Fighter(FIGHTERS.bram, 300, 1);
    this.p2 = new Fighter(FIGHTERS.nyx, 900, -1);
    this.projectiles = [];
    this.sparks = [];
    this.shockwaves = [];
    this.hitstop = 0;
    this.winner = null; // 'p1' | 'p2' | 'draw'
    this.roundWinner = null;
    this.announce = '';
    this.announceTime = 0;
    this.flash = 0; // white flash frames after a K.O.
  }

  resetMatch() {
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.reset(300, 1);
    this.p2.reset(900, -1);
    this.projectiles = [];
    this.sparks = [];
    this.shockwaves = [];
    this.hitstop = 0;
    this.flash = 0;
    this.timeLeft = ROUND_TIME;
    this.timeAccumulator = 0;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.roundWinner = null;
    this.announce = `ROUND ${this.round}`;
    this.announceTime = INTRO_FRAMES;
  }

  startMatch() {
    this.resetMatch();
    sfx.round();
  }

  // One fixed step. Returns an event flag so the caller can react to a round
  // or match ending without polling the phase every frame.
  step(dt, intent1, intent2) {
    this.phaseTime += 1;
    if (this.announceTime > 0) this.announceTime -= 1;
    if (this.flash > 0) this.flash -= 1;
    this.updateParticles(dt);

    if (this.phase === PHASE.TITLE || this.phase === PHASE.MATCH_END) return EVENT.NONE;

    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime >= INTRO_FRAMES) {
        this.phase = PHASE.FIGHT;
        this.phaseTime = 0;
        this.announce = 'FIGHT!';
        this.announceTime = 45;
      }
      return EVENT.NONE;
    }

    if (this.phase === PHASE.ROUND_END) {
      // Let the loser lie and the winner pose, then move on.
      if (this.phaseTime >= ROUND_END_FRAMES) {
        if (this.winner) {
          this.phase = PHASE.MATCH_END;
          this.phaseTime = 0;
          this.announce = this.winner === 'p1' ? 'BRAM WINS THE FORGE!' : 'NYX WINS THE FORGE!';
          this.announceTime = 600;
          return EVENT.MATCH_OVER;
        }
        this.round += 1;
        this.startRound();
      }
      return EVENT.NONE;
    }

    // FIGHT phase. Hitstop freezes the fighters (not the sparks) for a beat.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return EVENT.NONE;
    }

    this.timeAccumulator += dt;
    if (this.timeAccumulator >= 1) {
      this.timeAccumulator -= 1;
      this.timeLeft -= 1;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.endRound(this.p1.hp === this.p2.hp ? 'draw' : this.p1.hp > this.p2.hp ? 'p1' : 'p2');
        return EVENT.ROUND_OVER;
      }
    }

    this.faceEachOther();
    this.p1.update(intent1, dt);
    this.p2.update(intent2, dt);
    this.separateBodies();
    this.resolveAttacks();
    this.updateProjectiles(dt);
    return EVENT.NONE;
  }

  faceEachOther() {
    if (this.p1.state === STATE.KO || this.p2.state === STATE.KO) return;
    const dir = this.p2.centreX >= this.p1.centreX ? 1 : -1;
    if (this.p1.onGround && this.p1.state !== STATE.ATTACK) this.p1.facing = dir;
    if (this.p2.onGround && this.p2.state !== STATE.ATTACK) this.p2.facing = -dir;
  }

  separateBodies() {
    const a = this.p1;
    const b = this.p2;
    if (a.y !== FLOOR_Y || b.y !== FLOOR_Y) return;
    const overlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    if (overlap > 0) {
      const push = overlap / 2 + 1;
      if (a.centreX < b.centreX) { a.x -= push; b.x += push; }
      else { a.x += push; b.x -= push; }
      a.x = Math.max(STAGE.left, Math.min(STAGE.right - a.width, a.x));
      b.x = Math.max(STAGE.left, Math.min(STAGE.right - b.width, b.x));
    }
  }

  resolveAttacks() {
    this.tryHit(this.p1, this.p2);
    this.tryHit(this.p2, this.p1);
  }

  tryHit(attacker, defender) {
    if (!attacker.attackIsActive() || attacker.attackHasHit) return;
    const move = MOVES[attacker.attack];
    if (attacker.attack === 'special') {
      // The special is a projectile: it leaves on the first active frame.
      this.spawnProjectile(attacker);
      attacker.attackHasHit = true;
      sfx.special();
      return;
    }
    const reach = attacker.front + attacker.facing * move.range;
    // The defender's near edge is the one facing the attacker; a swing lands
    // when its reach passes that edge while the attacker's front is still
    // inside the defender's far edge.
    const attackerLeft = attacker.centreX < defender.centreX;
    const nearEdge = attackerLeft ? defender.x : defender.x + defender.width;
    const farEdge = attackerLeft ? defender.x + defender.width : defender.x;
    const inRange = attacker.facing === 1
      ? reach >= nearEdge && attacker.front <= farEdge + 4
      : reach <= nearEdge && attacker.front >= farEdge - 4;
    const heightsOverlap = attacker.y < defender.y + defender.height && attacker.y + attacker.height > defender.y;
    if (!inRange || !heightsOverlap) return;
    attacker.attackHasHit = true;
    this.landHit(attacker, defender, move);
  }

  landHit(attacker, defender, move) {
    const blocked = defender.blocking && defender.onGround;
    const dealt = defender.takeHit(move, blocked);
    attacker.meter = Math.min(100, attacker.meter + (blocked ? 4 : 10));
    defender.meter = Math.min(100, defender.meter + (blocked ? 6 : 4));
    defender.hitstunFrames = move.damage >= 13 ? 22 : 14;
    const sparkX = defender.centreX - defender.facing * defender.width * 0.3;
    const sparkY = defender.y - defender.height * 0.55;
    this.burstSparks(sparkX, sparkY, move.spark, blocked);
    if (!blocked) {
      defender.vx = attacker.facing * move.knockback;
      this.hitstop = move.hitstop;
      this.shockwaves.push({ x: sparkX, y: sparkY, r: 8, max: move.spark === 'big' ? 90 : 52, life: 14 });
      if (move.damage >= 13) sfx.hitHeavy(); else sfx.hitLight();
    } else {
      sfx.block();
    }
    if (defender.hp === 0) this.endRound(attacker === this.p1 ? 'p1' : 'p2');
  }

  spawnProjectile(attacker) {
    const y = attacker.y - attacker.height * 0.6;
    this.projectiles.push({
      owner: attacker === this.p1 ? 'p1' : 'p2',
      x: attacker.front + attacker.facing * 10,
      y,
      vx: attacker.facing * MOVES.special.projectileSpeed,
      color: attacker.def.glow,
      core: attacker.def.color,
      life: 120,
    });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.life -= 1;
      const target = p.owner === 'p1' ? this.p2 : this.p1;
      const hit = p.x > target.x - 6 && p.x < target.x + target.width + 6
        && p.y > target.y - target.height && p.y < target.y + 8;
      if (hit) {
        this.projectiles.splice(i, 1);
        this.landHit(p.owner === 'p1' ? this.p1 : this.p2, target, MOVES.special);
        continue;
      }
      if (p.x < STAGE.left - 40 || p.x > STAGE.right + 40 || p.life <= 0) this.projectiles.splice(i, 1);
    }
  }

  burstSparks(x, y, size, blocked) {
    const count = size === 'big' ? 22 : size === 'burst' ? 30 : 12;
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const speed = 120 + this.random() * (size === 'small' ? 220 : 420);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 14 + Math.floor(this.random() * 12),
        maxLife: 26,
        color: blocked ? '#9fd8ff' : i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffb347' : '#ff5a2a',
        size: 2 + this.random() * (size === 'small' ? 2 : 4),
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 500 * dt;
      s.life -= 1;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const w = this.shockwaves[i];
      w.r += 7;
      w.life -= 1;
      if (w.life <= 0 || w.r > w.max) this.shockwaves.splice(i, 1);
    }
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner === 'p1') this.p1.roundsWon += 1;
    if (winner === 'p2') this.p2.roundsWon += 1;
    const loser = winner === 'p1' ? this.p2 : winner === 'p2' ? this.p1 : null;
    if (loser && loser.state !== STATE.KO) loser.setState(STATE.KO);
    const champ = winner === 'p1' ? this.p1 : winner === 'p2' ? this.p2 : null;
    if (champ) champ.setState(STATE.WIN);
    if (winner === 'draw') {
      this.announce = 'DRAW';
    } else {
      this.announce = winner === 'p1' ? 'K.O.!  BRAM TAKES THE ROUND' : 'K.O.!  NYX TAKES THE ROUND';
      this.flash = 8;
      sfx.ko();
    }
    this.announceTime = ROUND_END_FRAMES;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    if (this.p1.roundsWon >= ROUNDS_TO_WIN) this.winner = 'p1';
    else if (this.p2.roundsWon >= ROUNDS_TO_WIN) this.winner = 'p2';
  }

  // Back to the title screen after a match, keeping the fighters where they fell.
  backToTitle() {
    this.phase = PHASE.TITLE;
    this.phaseTime = 0;
    this.winner = null;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.p1.reset(300, 1);
    this.p2.reset(900, -1);
    this.projectiles = [];
    this.sparks = [];
  }
}
