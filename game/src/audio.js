// Tiny WebAudio synth: every sound is generated, nothing is loaded.
// Audio starts on the first user gesture, as browsers require.

let ctx = null;
let muted = false;
try { muted = localStorage.getItem('sunpatch-muted') === '1'; } catch { /* ignore */ }

export function isMuted() { return muted; }
export function setMuted(value) {
  muted = value;
  try { localStorage.setItem('sunpatch-muted', value ? '1' : '0'); } catch { /* ignore */ }
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, { gain = 0.12, freq = 1400, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.7;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, { type: 'triangle', gain: 0.08 }); },
  plant() { tone(320, 0.12, { type: 'sine', gain: 0.18, slide: 220 }); noiseBurst(0.08, { gain: 0.05, freq: 500 }); },
  water() { noiseBurst(0.35, { gain: 0.14, freq: 1600 }); noiseBurst(0.25, { gain: 0.08, freq: 900, delay: 0.08 }); },
  harvest() { [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', gain: 0.14, delay: i * 0.07 })); },
  coin() { tone(988, 0.09, { type: 'square', gain: 0.06 }); tone(1319, 0.16, { type: 'square', gain: 0.06, delay: 0.07 }); },
  shoo() { tone(880, 0.1, { type: 'sawtooth', gain: 0.05, slide: 500 }); },
  compost() { noiseBurst(0.2, { gain: 0.1, freq: 400 }); },
  shovel() { noiseBurst(0.12, { gain: 0.12, freq: 300 }); tone(140, 0.1, { gain: 0.1, slide: -60 }); },
  denied() { tone(196, 0.14, { type: 'square', gain: 0.07 }); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.12, delay: i * 0.11 })); },
  unlock() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.13, delay: i * 0.09 })); },
  bird() {
    const base = 2200 + Math.random() * 600;
    tone(base, 0.07, { type: 'sine', gain: 0.03, slide: 300 });
    tone(base + 200, 0.06, { type: 'sine', gain: 0.025, slide: -200, delay: 0.1 });
  },
};

let birdTimer = null;
export function startAmbience() {
  if (birdTimer) return;
  birdTimer = setInterval(() => {
    if (!muted && Math.random() < 0.4) sfx.bird();
  }, 5000);
}
