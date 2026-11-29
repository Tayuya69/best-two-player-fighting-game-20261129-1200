// Ember Clash — entry point: canvas setup, the 60 fps loop, title / rematch
// flow and the ?shot= staging mode the screenshots are taken from.
// ?shot=start|play|special|end renders one staged frame and stops, so the
// screenshot is exactly the frame the game produced.

import { STEP, VIEW } from './config.js';
import { Input } from './input.js';
import { World, PHASE } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = new World();
const input = new Input();

// Debug / play-test hook: the world and its phase are readable from the console.
window.__fight = { world, PHASE, input };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announceStatus() {
  if (!status) return;
  if (world.phase === PHASE.TITLE) status.textContent = 'Ember Clash title screen. Press Enter or click to fight.';
  else if (world.phase === PHASE.MATCH_END) status.textContent = `${world.announce} Press Enter or click for a rematch.`;
  else status.textContent = `Round ${world.round}. Bram ${world.p1.hp} health, Nyx ${world.p2.hp} health, ${world.timeLeft} seconds left.`;
}

input.onConfirm = () => {
  ensureAudio();
  if (world.phase === PHASE.TITLE || world.phase === PHASE.MATCH_END) {
    world.startMatch();
    announceStatus();
  }
};
input.onMute = () => {
  toggleMute();
  if (status) status.textContent = isMuted() ? 'Sound muted.' : 'Sound on.';
};
input.onAnyKey = () => ensureAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Staged mode: one deterministic frame, no loop, no sound.
  stageShot(shot, world);
  render(ctx, world);
  document.title = `Ember Clash — ${shot}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(100, now - last);
    last = now;
    accumulator += elapsed / 1000;
    const snap = input.frame();
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      world.step(STEP, snap.p1, snap.p2);
      accumulator -= STEP;
      guard += 1;
    }
    render(ctx, world);
    if (world.phaseTime % 30 === 0) announceStatus();
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
