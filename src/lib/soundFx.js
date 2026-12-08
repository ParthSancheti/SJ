let sharedCtx = null;
let muted = false;
let lastTickAt = 0;
let lastScratchAt = 0;

function getCtx() {
  if (muted || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(next) {
  muted = Boolean(next);
}

/**
 * Crisp mechanical ratchet click ("cut!") triggered on every wheel peg pass.
 * @param {number} speedNorm 0..1 rotational velocity factor
 */
export function playWheelTick(speedNorm = 0.6) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - lastTickAt < 0.022) return;
  lastTickAt = now;

  const osc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  const baseFreq = 760 + Math.min(1, Math.max(0, speedNorm)) * 420;

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.028);

  clickGain.gain.setValueAtTime(0.16, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

  osc.connect(clickGain);
  clickGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

/** Brass latch release + warm upward swell on 3D gift box opening. */
export function playBoxUnlock() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0, 0.09].forEach((offset, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(i === 0 ? 440 : 660, now + offset);
    osc.frequency.exponentialRampToValueAtTime(i === 0 ? 580 : 990, now + offset + 0.14);
    gain.gain.setValueAtTime(0.14, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.17);
  });
}

/** Tactile foil brush whisper during scratch gestures. */
export function playScratchGrain() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - lastScratchAt < 0.065) return;
  lastScratchAt = now;

  const bufferSize = Math.floor(ctx.sampleRate * 0.035);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.25;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 3400;
  filter.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

/** Luxury major-9th celebration arpeggio on draw reward reveal. */
export function playWinFanfare() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.58);
  });
}
