// Ember Clash — tiny WebAudio synth for hits, blocks, jumps and the K.O. bell.
// No audio files: every sound is an oscillator shaped in code, created lazily on
// the first user gesture so the page never needs autoplay permission up front.

let context = null;
let muted = false;

export function ensureAudio() {
  if (context === null) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = false;
    }
  }
  if (context && context.state === 'suspended') context.resume();
  return context || null;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noise(duration, volume, lowpass) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export const sfx = {
  hitLight() { tone(220, 0.08, 'square', 0.12, 110); noise(0.06, 0.14, 3000); },
  hitHeavy() { tone(140, 0.16, 'square', 0.18, 55); noise(0.14, 0.2, 1800); },
  block() { tone(520, 0.05, 'triangle', 0.1, 420); },
  jump() { tone(300, 0.12, 'sine', 0.08, 560); },
  special() { tone(880, 0.2, 'sawtooth', 0.09, 220); noise(0.18, 0.08, 5000); },
  ko() { tone(660, 0.5, 'triangle', 0.2, 660); tone(440, 0.7, 'triangle', 0.16, 440); noise(0.4, 0.12, 900); },
  round() { tone(523, 0.12, 'triangle', 0.14); tone(784, 0.18, 'triangle', 0.14); },
};
