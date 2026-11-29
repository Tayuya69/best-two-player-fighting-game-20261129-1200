// Ember Clash — one fighter: position, facing, health, meter and the state
// machine (idle / walk / jump / crouch / block / attack / hitstun / ko).
// A fighter knows nothing about the canvas; the world drives it, the renderer draws it.

import { FLOOR_Y, GRAVITY, JUMP_SPEED, MOVES, STAGE, WALK_SPEED } from './config.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = 100;
    this.maxHp = 100;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0; // frames spent in this state
    this.attack = null; // active move key, while attacking
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.roundsWon = 0;
    this.onGround = true;
    this.walkPhase = 0;
    this.hitstunFrames = 14;
  }

  get width() { return this.def.width; }
  get height() { return this.state === STATE.CROUCH || this.state === STATE.BLOCK ? this.def.height * 0.72 : this.def.height; }
  get front() { return this.facing === 1 ? this.x + this.width : this.x; }
  get centreX() { return this.x + this.width / 2; }
  get blocking() { return this.state === STATE.BLOCK; }
  get busy() { return this.state === STATE.ATTACK || this.state === STATE.HIT || this.state === STATE.KO; }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.attack = null;
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.onGround = true;
  }

  setState(next) {
    if (this.state === next) return;
    this.state = next;
    this.stateTime = 0;
    if (next !== STATE.ATTACK) this.attack = null;
  }

  startAttack(move) {
    // A swing already in progress is never restarted: holding the button must
    // not reset its frame count, or the active window never arrives.
    if (this.state === STATE.ATTACK) return false;
    if (this.specialCooldown > 0 && move === 'special') return false;
    this.attack = move;
    this.attackHasHit = false;
    if (move === 'special') this.specialCooldown = MOVES.special.cooldown;
    this.setState(STATE.ATTACK);
    this.stateTime = 0;
    return true;
  }

  // The attack's active window: has it started swinging and not yet recovered?
  attackIsActive() {
    if (this.state !== STATE.ATTACK || !this.attack) return false;
    const move = MOVES[this.attack];
    return this.stateTime >= move.startup && this.stateTime < move.startup + move.active;
  }

  attackTotalFrames() {
    const move = MOVES[this.attack];
    return move.startup + move.active + move.recover;
  }

  takeHit(move, blocked) {
    if (this.state === STATE.KO) return 0;
    const damage = blocked ? 1 : move.damage;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp === 0) {
      this.setState(STATE.KO);
      return damage;
    }
    if (!blocked) {
      this.setState(STATE.HIT);
      this.stateTime = 0;
    }
    return damage;
  }

  update(intent, dt) {
    this.stateTime += 1;
    if (this.specialCooldown > 0) this.specialCooldown -= 1;
    if (this.state === STATE.KO || this.state === STATE.WIN) return;

    // Hitstun lasts 14 frames for a light hit, 22 for a heavy one (set by world).
    if (this.state === STATE.HIT) {
      if (this.stateTime >= this.hitstunFrames) this.setState(STATE.IDLE);
      this.applyPhysics(dt);
      return;
    }

    if (this.state === STATE.ATTACK) {
      if (this.stateTime >= this.attackTotalFrames()) this.setState(STATE.IDLE);
      this.applyPhysics(dt);
      return;
    }

    // Movement and new actions, only when free and on the ground (or jumping).
    const speed = this.def.speed || WALK_SPEED;
    let move = 0;
    if (intent.left) move -= 1;
    if (intent.right) move += 1;
    const wantBlock = intent.block && this.onGround;

    if (this.onGround) {
      if (wantBlock) {
        this.setState(STATE.BLOCK);
        this.vx = 0;
      } else if (intent.jump) {
        this.vy = -JUMP_SPEED;
        this.onGround = false;
        this.setState(STATE.JUMP);
      } else if (move !== 0) {
        this.setState(STATE.WALK);
        this.vx = move * speed;
        this.walkPhase += dt * 10;
      } else {
        this.setState(STATE.IDLE);
        this.vx = 0;
      }
      // Attacks are ground-only and beat blocking; a crouching fighter (down
      // without block held... here S is block/crouch) blocks instead of attacking.
      if (this.state !== STATE.BLOCK) {
        if (intent.light) this.startAttack('light');
        else if (intent.heavy) this.startAttack('heavy');
        else if (intent.special) this.startAttack('special');
      }
    } else {
      this.setState(STATE.JUMP);
      this.vx = move * speed * 0.8;
    }
    this.applyPhysics(dt);
  }

  applyPhysics(dt) {
    this.x += this.vx * dt;
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) this.setState(STATE.IDLE);
      }
    }
    if (this.x < STAGE.left) this.x = STAGE.left;
    if (this.x + this.width > STAGE.right) this.x = STAGE.right - this.width;
  }
}
