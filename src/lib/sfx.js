/**
 * Opening-gift sound kit, synthesised with Web Audio (no files to download).
 * Sound starts only after the visitor's first tap (browser autoplay rules) and can be muted.
 */

let ctx = null;
let master = null;
let muted = false;
let noiseBuf = null;
let lastTick = 0;
const listeners = new Set();

try {
  muted = localStorage.getItem('retobiz:sfx-muted') === '1';
} catch {
  // ignore
}

function audio() {
  if (muted || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master.connect(comp);
      comp.connect(ctx.destination);
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function noise() {
  const c = audio();
  if (!c) return null;
  if (!noiseBuf) {
    const len = Math.floor(c.sampleRate * 1.2);
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  return src;
}

function env(gainNode, t, peak, attack, decay) {
  gainNode.gain.cancelScheduledValues(t);
  gainNode.gain.setValueAtTime(0.0001, t);
  gainNode.gain.exponentialRampToValueAtTime(peak, t + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone(type, freq, t, { peak = 0.2, attack = 0.005, decay = 0.3, glideTo, filter } = {}) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + attack + decay);
  env(g, t, peak, attack, decay);
  if (filter) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filter, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(300, filter / 4), t + attack + decay);
    o.connect(f);
    f.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(master);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

export const sfx = {
  isMuted: () => muted,
  setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem('retobiz:sfx-muted', muted ? '1' : '0');
    } catch {
      // ignore
    }
    if (muted && ctx) ctx.suspend().catch(() => {});
    listeners.forEach((fn) => fn(muted));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** Call inside the first tap so iOS unlocks audio. */
  unlock() {
    audio();
  },

  /** Wheel flapper hitting a peg: the "cut" in "cut-cut-cut". speed 0..1 */
  tick(speed = 0.5) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    if (t - lastTick < 0.028) return;
    lastTick = t;
    const n = noise();
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600 + speed * 1600;
    bp.Q.value = 3.5;
    const g = c.createGain();
    env(g, t, 0.55, 0.001, 0.028);
    n.connect(bp);
    bp.connect(g);
    g.connect(master);
    n.start(t, Math.random() * 0.8, 0.05);
    tone('square', 1250 + speed * 500, t, { peak: 0.06, attack: 0.001, decay: 0.022, glideTo: 500 });
  },

  /** Soft whoosh when the wheel is launched or the lid flies. */
  whoosh(duration = 0.6) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const n = noise();
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + duration * 0.6);
    f.frequency.exponentialRampToValueAtTime(900, t + duration);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + duration * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    n.connect(f);
    f.connect(g);
    g.connect(master);
    n.start(t, 0, duration + 0.05);
  },

  /** Box being shaken: velvet thump + ribbon rustle. strength 1..3 */
  thump(strength = 1) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    tone('sine', 120 + strength * 18, t, { peak: 0.35 + strength * 0.1, attack: 0.004, decay: 0.18, glideTo: 55 });
    const n = noise();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const g = c.createGain();
    env(g, t, 0.18, 0.003, 0.12);
    n.connect(f);
    f.connect(g);
    g.connect(master);
    n.start(t, Math.random(), 0.15);
    // tiny jingle inside the box
    [2093, 2637].forEach((fr, i) => tone('sine', fr * (1 + strength * 0.02), t + 0.04 + i * 0.03, { peak: 0.04, decay: 0.25 }));
  },

  /** Lid pops: latch click + bright pop. */
  pop() {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    tone('triangle', 520, t, { peak: 0.3, attack: 0.002, decay: 0.12, glideTo: 1400 });
    const n = noise();
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = c.createGain();
    env(g, t, 0.4, 0.001, 0.09);
    n.connect(hp);
    hp.connect(g);
    g.connect(master);
    n.start(t, 0.3, 0.12);
  },

  /** Rising shimmer while light pours out / foil clears. */
  shimmer(duration = 1.2) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const notes = [1568, 1760, 2093, 2349, 2637, 3136, 3520];
    for (let i = 0; i < 14; i += 1) {
      const fr = notes[Math.floor(Math.random() * notes.length)];
      tone('sine', fr, t + (i / 14) * duration, { peak: 0.05 + Math.random() * 0.04, attack: 0.004, decay: 0.5 });
    }
  },

  /** Celebration: brass "ta-daa" + glockenspiel run + sparkle tail. The happy sound. */
  fanfare() {
    const c = audio();
    if (!c) return;
    const t = c.currentTime + 0.02;
    const brass = (freqs, at, len, peak) =>
      freqs.forEach((f) => {
        tone('sawtooth', f, at, { peak, attack: 0.03, decay: len, filter: 2600 });
        tone('sawtooth', f * 1.004, at, { peak: peak * 0.6, attack: 0.03, decay: len, filter: 2200 });
      });
    brass([392, 493.88, 587.33], t, 0.16, 0.05); // G  (ta-)
    brass([523.25, 659.25, 783.99, 1046.5], t + 0.18, 1.1, 0.06); // C (-daa)
    const run = [1046.5, 1318.5, 1568, 2093, 2637, 3136];
    run.forEach((f, i) => {
      tone('sine', f, t + 0.2 + i * 0.065, { peak: 0.12, attack: 0.003, decay: 0.9 });
      tone('sine', f * 2.01, t + 0.2 + i * 0.065, { peak: 0.03, attack: 0.003, decay: 0.4 });
    });
    for (let i = 0; i < 10; i += 1) {
      tone('sine', 2500 + Math.random() * 2500, t + 0.7 + Math.random() * 0.9, { peak: 0.035, decay: 0.35 });
    }
  },

  /** Foil scratching: call often while the finger moves (throttled). speed 0..1 */
  scratch(speed = 0.5) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    if (t - lastTick < 0.045) return;
    lastTick = t;
    const n = noise();
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3000 + Math.random() * 2500;
    bp.Q.value = 0.8;
    const g = c.createGain();
    env(g, t, 0.06 + speed * 0.12, 0.004, 0.06);
    n.connect(bp);
    bp.connect(g);
    g.connect(master);
    n.start(t, Math.random(), 0.08);
  },

  /** Small UI confirm blip. */
  blip() {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    tone('sine', 880, t, { peak: 0.08, decay: 0.08 });
    tone('sine', 1320, t + 0.05, { peak: 0.06, decay: 0.12 });
  },
};

/** Short vibration, rate-limited so wheel ticks don't stack. */
let lastBuzz = 0;
export function buzz(pattern = 8) {
  try {
    const now = performance.now();
    if (typeof pattern === 'number' && now - lastBuzz < 45) return;
    lastBuzz = now;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate?.(pattern);
  } catch {
    // ignore
  }
}
