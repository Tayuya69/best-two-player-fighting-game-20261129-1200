// Ember Clash — keyboard input for two players on one keyboard, plus mouse.
// Player 1 owns the left side (A/D/W/S + F/G/H); Player 2 owns the arrows plus
// comma / period / slash (numpad 1/2/3 work too). Every frame the game reads a
// plain { left, right, jump, block, light, heavy, special } intent per player,
// so the world never touches DOM events directly.

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'light', KeyG: 'heavy', KeyH: 'special',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'light', Period: 'heavy', Slash: 'special',
  Numpad1: 'light', Numpad2: 'heavy', Numpad3: 'special',
};

function blankIntent() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
}

export class Input {
  constructor() {
    this.held = { p1: blankIntent(), p2: blankIntent() };
    // Edge-triggered presses, consumed once per frame by the world.
    this.pressed = { p1: blankIntent(), p2: blankIntent() };
    this.onConfirm = null; // called on Enter / click when a menu is showing
    this.onMute = null;
    this.onAnyKey = null;
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const p1 = P1_KEYS[event.code];
      const p2 = P2_KEYS[event.code];
      if (p1) {
        this.held.p1[p1] = true;
        this.pressed.p1[p1] = true;
        event.preventDefault();
      } else if (p2) {
        this.held.p2[p2] = true;
        this.pressed.p2[p2] = true;
        event.preventDefault();
      } else if (event.code === 'Enter' || event.code === 'Space') {
        if (this.onConfirm) this.onConfirm();
        event.preventDefault();
      } else if (event.code === 'KeyM') {
        if (this.onMute) this.onMute();
      } else if (event.code === 'KeyR') {
        if (this.onConfirm) this.onConfirm();
      }
      if (this.onAnyKey) this.onAnyKey();
    });
    window.addEventListener('keyup', (event) => {
      const p1 = P1_KEYS[event.code];
      const p2 = P2_KEYS[event.code];
      if (p1) this.held.p1[p1] = false;
      if (p2) this.held.p2[p2] = false;
    });
    window.addEventListener('blur', () => {
      this.held = { p1: blankIntent(), p2: blankIntent() };
    });
    window.addEventListener('mousedown', () => {
      if (this.onConfirm) this.onConfirm();
      if (this.onAnyKey) this.onAnyKey();
    });
  }

  // Snapshot the held keys plus this frame's fresh presses, then clear presses.
  // Movement and block read the held state; jump and attacks are edges, true
  // only on the frame their key went down. (A spread of `pressed` over `held`
  // would clobber held keys with false — movement must come from held alone.)
  frame() {
    const snapFor = (held, pressed) => ({
      left: held.left,
      right: held.right,
      block: held.block,
      jump: pressed.jump,
      light: pressed.light,
      heavy: pressed.heavy,
      special: pressed.special,
    });
    const snap = {
      p1: snapFor(this.held.p1, this.pressed.p1),
      p2: snapFor(this.held.p2, this.pressed.p2),
    };
    this.pressed = { p1: blankIntent(), p2: blankIntent() };
    return snap;
  }
}
