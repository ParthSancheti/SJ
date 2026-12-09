import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared scratch-card engine (used by the jewellery 24K card and the medical silver card).
 *
 * - Soft-edged brush on a canvas foil, painted by the caller (`paintFoil`).
 * - A coin follows the finger and tilts with the stroke direction.
 * - Foil flakes fall from the brush; sparkles twinkle on the uncovered prize.
 * - Idle hint: a coin draws a zig-zag until the first touch.
 * - Progress ring fills toward `threshold`; at the threshold the rest of the foil
 *   dissolves outward from the last touch point, then the prize pops.
 * - Desktop: card tilts gently under the mouse. Reduced motion: no particles, instant clear.
 * - Keyboard / one-tap: `revealLabel` button.
 */

const TAU = Math.PI * 2;

function reducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export default function ScratchSurface({
  paintFoil,
  children,
  threshold = 0.5,
  brush = 0.11,
  flakeColors = ['#f3dfa9', '#d4a85a', '#fff6dc', '#b98a3e'],
  coin = null,
  hint = 'Scratch here',
  revealLabel = 'Reveal without scratching',
  disabled = false,
  aspect = 1.55,
  className = '',
  onStart,
  onStroke,
  onProgress,
  onReveal,
}) {
  const cardRef = useRef(null);
  const foilRef = useRef(null);
  const fxRef = useRef(null);
  const coinRef = useRef(null);
  const st = useRef({ w: 0, h: 0, dpr: 1, down: false, last: null, started: false, done: false, moves: 0, parts: [], raf: 0, angle: 0 });
  const [phase, setPhase] = useState('idle'); // idle | scratching | clearing | revealed
  const [progress, setProgress] = useState(0);
  const cb = useRef({ onStart, onStroke, onProgress, onReveal, paintFoil });
  cb.current = { onStart, onStroke, onProgress, onReveal, paintFoil };
  const reduced = useRef(false);

  /* ------------------------------------------------ sizing + foil */
  const setup = useCallback(() => {
    const card = cardRef.current;
    const foil = foilRef.current;
    const fx = fxRef.current;
    if (!card || !foil || !fx || st.current.done) return;
    const w = card.clientWidth;
    const h = card.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [foil, fx]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    }
    Object.assign(st.current, { w, h, dpr });
    const g = foil.getContext('2d', { willReadFrequently: true });
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    cb.current.paintFoil?.(g, w, h);
  }, []);

  useEffect(() => {
    reduced.current = reducedMotion();
    setup();
    document.fonts?.ready?.then(setup);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (!st.current.started) setup(); }) : null;
    ro?.observe(cardRef.current);
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(st.current.raf);
    };
  }, [setup]);

  /* ------------------------------------------------ particles loop */
  const loop = useCallback(() => {
    const s = st.current;
    const fx = fxRef.current;
    if (!fx) return;
    const g = fx.getContext('2d');
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.clearRect(0, 0, s.w, s.h);
    const now = performance.now();
    s.parts = s.parts.filter((p) => now - p.t0 < p.life);
    for (const p of s.parts) {
      const k = (now - p.t0) / p.life;
      if (p.kind === 'flake') {
        p.vy += 0.35;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = 1 - k;
        g.fillStyle = p.c;
        g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
      } else {
        const a = Math.sin(k * Math.PI);
        g.save();
        g.translate(p.x, p.y);
        g.globalAlpha = a;
        g.strokeStyle = p.c;
        g.lineWidth = 1.4;
        const r = p.s * (0.6 + a * 0.6);
        g.beginPath();
        g.moveTo(-r, 0); g.lineTo(r, 0);
        g.moveTo(0, -r); g.lineTo(0, r);
        g.stroke();
        g.beginPath();
        g.arc(0, 0, r * 0.22, 0, TAU);
        g.fillStyle = p.c;
        g.fill();
        g.restore();
      }
    }
    s.raf = s.parts.length ? requestAnimationFrame(loop) : 0;
  }, []);
  const kick = () => {
    if (!st.current.raf) st.current.raf = requestAnimationFrame(loop);
  };

  const flakes = (x, y, n, spread = 1) => {
    if (reduced.current) return;
    const s = st.current;
    for (let i = 0; i < n; i += 1) {
      s.parts.push({
        kind: 'flake', x, y, t0: performance.now(), life: 650 + Math.random() * 500,
        vx: (Math.random() - 0.5) * 3.2 * spread, vy: -Math.random() * 2.4 * spread,
        s: 3 + Math.random() * 5, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.4,
        c: flakeColors[Math.floor(Math.random() * flakeColors.length)],
      });
    }
    kick();
  };
  const sparkle = (x, y) => {
    if (reduced.current) return;
    st.current.parts.push({ kind: 'spark', x, y, t0: performance.now(), life: 700 + Math.random() * 400, s: 4 + Math.random() * 5, c: '#ffffff' });
    kick();
  };

  /* ------------------------------------------------ measure + finish */
  const measure = () => {
    const c = foilRef.current;
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let total = 0;
    const step = Math.max(8, Math.round(c.width / 60));
    for (let y = 0; y < c.height; y += step) {
      for (let x = 0; x < c.width; x += step) {
        total += 1;
        if (d[(y * c.width + x) * 4 + 3] < 90) clear += 1;
      }
    }
    return clear / total;
  };

  const finish = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    s.down = false;
    setProgress(1);
    cb.current.onProgress?.(1);
    const foil = foilRef.current;
    const g = foil.getContext('2d');
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    const origin = s.last ?? { x: s.w / 2, y: s.h / 2 };
    const maxR = Math.hypot(Math.max(origin.x, s.w - origin.x), Math.max(origin.y, s.h - origin.y)) + 20;
    if (reduced.current) {
      g.clearRect(0, 0, s.w, s.h);
      setPhase('revealed');
      cb.current.onReveal?.();
      return;
    }
    setPhase('clearing');
    const t0 = performance.now();
    const dur = 620;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / dur));
      const e = 1 - (1 - k) ** 3;
      const r = Math.max(1, maxR * e);
      const grad = g.createRadialGradient(origin.x, origin.y, Math.max(0, r - 40), origin.x, origin.y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(origin.x, origin.y, r, 0, TAU);
      g.fill();
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(origin.x, origin.y, Math.max(0, r - 38), 0, TAU);
      g.fill();
      // ring of flakes at the dissolve edge
      if (k < 0.9) {
        for (let i = 0; i < 6; i += 1) {
          const a = Math.random() * TAU;
          const fx = origin.x + Math.cos(a) * r;
          const fy = origin.y + Math.sin(a) * r;
          if (fx > 0 && fx < s.w && fy > 0 && fy < s.h) flakes(fx, fy, 1, 1.6);
        }
      }
      if (k < 1) requestAnimationFrame(step);
      else {
        g.clearRect(0, 0, s.w, s.h);
        setPhase('revealed');
        for (let i = 0; i < 14; i += 1) setTimeout(() => sparkle(Math.random() * s.w, Math.random() * s.h), i * 70);
        cb.current.onReveal?.();
      }
    };
    requestAnimationFrame(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------ drawing */
  const stamp = (g, x, y, r) => {
    const grad = g.createRadialGradient(x, y, r * 0.55, x, y, r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };

  const scratchTo = (x, y) => {
    const s = st.current;
    const g = foilRef.current.getContext('2d', { willReadFrequently: true });
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    const r = Math.max(20, s.w * brush);
    const from = s.last ?? { x, y };
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (r * 0.3)));
    for (let i = 1; i <= steps; i += 1) {
      stamp(g, from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps, r);
    }
    if (dist > 0.5) s.angle = Math.atan2(y - from.y, x - from.x);
    s.last = { x, y };
    const speed = Math.min(1, dist / 28);
    if (dist > 2) flakes(x, y, Math.ceil(1 + speed * 3));
    if (Math.random() < 0.18) sparkle(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r);
    cb.current.onStroke?.(speed);
    s.moves += 1;
    if (s.moves % 6 === 0) {
      const p = measure();
      setProgress(p);
      cb.current.onProgress?.(p);
      if (p >= threshold) finish();
    }
  };

  const moveCoin = (x, y, visible) => {
    const el = coinRef.current;
    if (!el) return;
    const tilt = Math.sin(st.current.angle) * 18;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg) scale(${visible ? 1 : 0.6})`;
    el.style.opacity = visible ? '1' : '0';
  };

  const local = (e) => {
    const r = foilRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e) => {
    const s = st.current;
    if (s.done || disabled) return;
    e.preventDefault();
    foilRef.current.setPointerCapture?.(e.pointerId);
    s.down = true;
    s.last = null;
    if (!s.started) {
      s.started = true;
      setPhase('scratching');
      cb.current.onStart?.();
    }
    const p = local(e);
    moveCoin(p.x, p.y, true);
    scratchTo(p.x, p.y);
  };
  const onMove = (e) => {
    const s = st.current;
    const p = local(e);
    if (e.pointerType === 'mouse' && !s.down && !s.done) {
      // desktop tilt
      const card = cardRef.current;
      card.style.setProperty('--rx', `${((p.y / s.h) - 0.5) * -6}deg`);
      card.style.setProperty('--ry', `${((p.x / s.w) - 0.5) * 8}deg`);
      moveCoin(p.x, p.y, true);
    }
    if (!s.down || s.done) return;
    moveCoin(p.x, p.y, true);
    scratchTo(p.x, p.y);
  };
  const onUp = (e) => {
    const s = st.current;
    s.down = false;
    s.last = null;
    if (e?.pointerType !== 'mouse') moveCoin(-100, -100, false);
    if (!s.done && s.started) {
      const p = measure();
      setProgress(p);
      cb.current.onProgress?.(p);
      if (p >= threshold) finish();
    }
  };
  const onLeave = () => {
    const card = cardRef.current;
    card?.style.setProperty('--rx', '0deg');
    card?.style.setProperty('--ry', '0deg');
    if (!st.current.down) moveCoin(-100, -100, false);
  };

  const revealAll = () => {
    if (st.current.done) return;
    if (!st.current.started) {
      st.current.started = true;
      cb.current.onStart?.();
    }
    finish();
  };

  const pct = Math.min(1, progress / threshold);
  return (
    <div className={`scr is-${phase} ${disabled ? 'is-disabled' : ''} ${className}`}>
      <div className="scr__card" ref={cardRef} style={{ aspectRatio: aspect }}>
        <div className="scr__prize">{children}</div>
        <canvas
          ref={foilRef}
          className="scr__foil"
          aria-hidden="true"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
        />
        <canvas ref={fxRef} className="scr__fx" aria-hidden="true" />
        <span className="scr__sheen" aria-hidden="true" />
        {phase === 'idle' ? (
          <span className="scr__hint" aria-hidden="true">
            <span className="scr__hint-coin">{coin}</span>
            <span className="scr__hint-label">{hint}</span>
          </span>
        ) : null}
        <span className="scr__coin" ref={coinRef} aria-hidden="true">{coin}</span>
      </div>
      <div className="scr__meta">
        <span className="scr__ring" role="progressbar" aria-label="Foil removed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" className="scr__ring-bg" />
            <circle cx="18" cy="18" r="15.5" className="scr__ring-fg" style={{ strokeDashoffset: 97.4 * (1 - pct) }} />
          </svg>
          <span>{Math.round(pct * 100)}%</span>
        </span>
        <span className="scr__status" aria-live="polite">
          {phase === 'revealed' ? 'Revealed!' : phase === 'clearing' ? 'Almost there…' : phase === 'scratching' ? (pct > 0.6 ? 'Thoda aur…' : 'Keep going') : 'Scratch to reveal'}
        </span>
        {phase === 'idle' || phase === 'scratching' ? (
          <button type="button" className="scr__reveal" onClick={revealAll} disabled={disabled}>{revealLabel}</button>
        ) : null}
      </div>
    </div>
  );
}
