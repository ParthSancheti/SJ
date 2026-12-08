import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { sfx, buzz } from '../lib/sfx.js';

/**
 * Casino-grade prize wheel on <canvas>.
 * - Pegs between segments flick the pointer and play a "cut" tick each time (faster spin, higher tick).
 * - Chasing rim bulbs: slow idle chase, fast while spinning, all blink on a win.
 * - The landing segment is decided BEFORE the spin by the reward logic (server or local odds);
 *   the wheel only animates to it. Flick the wheel or press the hub to spin.
 */

const TAU = Math.PI * 2;
const PALETTE = [
  { fill: '#7A1424', ink: '#FFF3DC', sub: '#F3D9A4' },
  { fill: '#FBF3E4', ink: '#4A0A15', sub: '#8A5A2B' },
  { fill: '#4A0A15', ink: '#F7DFA8', sub: '#E7C27C' },
  { fill: '#F0D59A', ink: '#4A0A15', sub: '#6E3B12' },
];

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawFace(segments, size, dpr, fonts) {
  const c = document.createElement('canvas');
  c.width = Math.round(size * dpr);
  c.height = Math.round(size * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const cx = size / 2;
  const R = size * 0.415;
  const n = segments.length;
  const seg = TAU / n;
  g.translate(cx, cx);

  for (let i = 0; i < n; i += 1) {
    const p = PALETTE[i % PALETTE.length];
    const a0 = -Math.PI / 2 + i * seg - seg / 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R, a0, a0 + seg);
    g.closePath();
    g.fillStyle = p.fill;
    g.fill();
    // inner shading for depth
    const sh = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    sh.addColorStop(0, 'rgba(255,255,255,0.10)');
    sh.addColorStop(0.75, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = sh;
    g.fill();
    // divider
    g.strokeStyle = 'rgba(214,170,92,0.9)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
    g.stroke();

    // label
    g.save();
    g.rotate(a0 + seg / 2);
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    const s = segments[i];
    g.fillStyle = p.ink;
    g.font = `700 ${Math.round(size * 0.058)}px ${fonts.display}`;
    g.fillText(s.big, R - size * 0.05, -size * 0.016);
    g.fillStyle = p.sub;
    g.font = `700 ${Math.round(size * 0.028)}px ${fonts.body}`;
    g.fillText(String(s.small).toUpperCase(), R - size * 0.05, size * 0.034);
    g.restore();
  }

  // pegs
  for (let i = 0; i < n; i += 1) {
    const a = -Math.PI / 2 + i * seg - seg / 2;
    const x = Math.cos(a) * (R - size * 0.012);
    const y = Math.sin(a) * (R - size * 0.012);
    const pg = g.createRadialGradient(x - 1, y - 1, 0, x, y, size * 0.016);
    pg.addColorStop(0, '#FFF6DC');
    pg.addColorStop(0.5, '#E2B867');
    pg.addColorStop(1, '#8A5A1F');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(x, y, size * 0.014, 0, TAU);
    g.fill();
  }

  // inner ring
  g.strokeStyle = 'rgba(240,205,134,0.55)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, 0, R * 0.36, 0, TAU);
  g.stroke();
  return c;
}

const ease = (x) => 1 - (1 - x) ** 4.2;

const SpinWheel = forwardRef(function SpinWheel({ segments, onRequest, onLand, reduced = false, disabled = false }, ref) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const st = useRef({
    angle: 0,
    spinning: false,
    from: 0,
    to: 0,
    t0: 0,
    dur: 5600,
    lastSeg: 0,
    flap: 0,
    flapV: 0,
    win: -1,
    winT: 0,
    face: null,
    size: 0,
    dpr: 1,
  });
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(false);
  const cb = useRef({ onRequest, onLand });
  cb.current = { onRequest, onLand };

  const n = segments.length;
  const seg = TAU / n;

  const paint = useCallback((now) => {
    const c = canvasRef.current;
    const s = st.current;
    if (!c || !s.face) return;
    const g = c.getContext('2d');
    const { size, dpr } = s;
    const cx = size / 2;
    const R = size * 0.415;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);

    // outer glow
    const glow = g.createRadialGradient(cx, cx, R * 0.9, cx, cx, size * 0.5);
    glow.addColorStop(0, 'rgba(243,201,120,0.35)');
    glow.addColorStop(1, 'rgba(243,201,120,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, size, size);

    // rim (metal)
    const rimG = g.createLinearGradient(0, 0, size, size);
    rimG.addColorStop(0, '#FFF0C4');
    rimG.addColorStop(0.3, '#D6A752');
    rimG.addColorStop(0.55, '#8C5A1C');
    rimG.addColorStop(0.8, '#E7C27C');
    rimG.addColorStop(1, '#7A4A16');
    g.fillStyle = rimG;
    g.beginPath();
    g.arc(cx, cx, R + size * 0.062, 0, TAU);
    g.fill();
    g.fillStyle = '#2A0710';
    g.beginPath();
    g.arc(cx, cx, R + size * 0.012, 0, TAU);
    g.fill();

    // bulbs
    const bulbs = 24;
    const speed = s.spinning ? 18 : 3;
    const chase = Math.floor((now / 1000) * speed);
    for (let i = 0; i < bulbs; i += 1) {
      const a = (i / bulbs) * TAU;
      const bx = cx + Math.cos(a) * (R + size * 0.037);
      const by = cx + Math.sin(a) * (R + size * 0.037);
      let on;
      if (s.win >= 0) on = Math.floor(now / 180) % 2 === i % 2;
      else on = (i + chase) % 4 === 0 || (i + chase) % 4 === 1;
      if (reduced && s.win < 0) on = i % 2 === 0;
      if (on) {
        const bg = g.createRadialGradient(bx, by, 0, bx, by, size * 0.026);
        bg.addColorStop(0, 'rgba(255,250,230,1)');
        bg.addColorStop(0.35, 'rgba(255,214,140,0.9)');
        bg.addColorStop(1, 'rgba(255,190,90,0)');
        g.fillStyle = bg;
        g.beginPath();
        g.arc(bx, by, size * 0.026, 0, TAU);
        g.fill();
      }
      g.fillStyle = on ? '#FFF7E0' : '#6B4413';
      g.beginPath();
      g.arc(bx, by, size * 0.0085, 0, TAU);
      g.fill();
    }

    // face
    g.save();
    g.translate(cx, cx);
    g.rotate(s.angle);
    g.drawImage(s.face, -cx, -cx, size, size);
    if (s.win >= 0) {
      const a0 = -Math.PI / 2 + s.win * seg - seg / 2;
      const pulse = 0.35 + 0.25 * Math.sin(now / 140);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, a0, a0 + seg);
      g.closePath();
      g.fillStyle = `rgba(255,236,180,${pulse})`;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#FFF3CF';
      g.stroke();
    }
    g.restore();

    // hub
    const hubR = size * 0.12;
    const hg = g.createRadialGradient(cx - hubR * 0.3, cx - hubR * 0.4, hubR * 0.1, cx, cx, hubR);
    hg.addColorStop(0, '#FFF3CF');
    hg.addColorStop(0.45, '#E2B867');
    hg.addColorStop(1, '#8A5A1F');
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 4;
    g.fillStyle = hg;
    g.beginPath();
    g.arc(cx, cx, hubR, 0, TAU);
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#4A0A15';
    g.beginPath();
    g.arc(cx, cx, hubR * 0.78, 0, TAU);
    g.fill();

    // pointer (flapper) at top, pivot above rim
    const px = cx;
    const py = cx - R - size * 0.075;
    g.save();
    g.translate(px, py);
    g.rotate(s.flap);
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    const pw = size * 0.052;
    const ph = size * 0.115;
    const pgd = g.createLinearGradient(-pw, 0, pw, 0);
    pgd.addColorStop(0, '#9A6522');
    pgd.addColorStop(0.5, '#FFEFC2');
    pgd.addColorStop(1, '#B07A2C');
    g.fillStyle = pgd;
    g.beginPath();
    g.moveTo(-pw, 0);
    g.quadraticCurveTo(0, -pw * 0.9, pw, 0);
    g.lineTo(0, ph);
    g.closePath();
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#7A1424';
    g.beginPath();
    g.arc(0, size * 0.006, size * 0.014, 0, TAU);
    g.fill();
    g.restore();
  }, [seg]);

  // build/resize
  useEffect(() => {
    const host = hostRef.current;
    const c = canvasRef.current;
    if (!host || !c) return undefined;
    const fonts = {
      display: getComputedStyle(document.documentElement).getPropertyValue('--go-font-display') || 'Georgia, serif',
      body: getComputedStyle(document.documentElement).getPropertyValue('--go-font-body') || 'system-ui, sans-serif',
    };
    const build = () => {
      const size = Math.max(240, Math.min(host.clientWidth, 440));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      c.width = Math.round(size * dpr);
      c.height = Math.round(size * dpr);
      c.style.width = `${size}px`;
      c.style.height = `${size}px`;
      st.current.size = size;
      st.current.dpr = dpr;
      st.current.face = drawFace(segments, size, dpr, fonts);
      paint(performance.now());
    };
    build();
    document.fonts?.ready?.then(build);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(build) : null;
    ro?.observe(host);
    return () => ro?.disconnect();
  }, [segments, paint]);

  // animation loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      const s = st.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (s.spinning) {
        const p = Math.min(1, (now - s.t0) / s.dur);
        const prev = s.angle;
        s.angle = s.from + (s.to - s.from) * ease(p);
        const vel = Math.abs(s.angle - prev) / Math.max(dt, 0.001); // rad/s
        // peg crossings under the pointer (pointer at angle 0 = top)
        const segNow = Math.floor((s.angle + seg / 2) / seg);
        if (segNow !== s.lastSeg) {
          const crossed = Math.min(3, Math.abs(segNow - s.lastSeg));
          s.lastSeg = segNow;
          const speedN = Math.min(1, vel / 18);
          for (let k = 0; k < crossed; k += 1) sfx.tick(speedN);
          if (speedN < 0.5) buzz(6);
          s.flapV += 0.9 + speedN * 0.6;
        }
        if (p >= 1) {
          s.spinning = false;
          const idx = ((Math.round(-s.angle / seg) % n) + n) % n;
          s.win = idx;
          s.winT = now;
          setSpinning(false);
          setLanded(true);
          cb.current.onLand?.(idx);
        }
      }
      // flapper spring
      s.flapV += -s.flap * 260 * dt - s.flapV * 14 * dt;
      s.flap += s.flapV * dt * 6;
      s.flap = Math.max(-0.15, Math.min(0.6, s.flap));
      paint(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paint, seg, n]);

  const spinTo = useCallback((index) => {
    const s = st.current;
    if (s.spinning || landed) return;
    sfx.unlock();
    sfx.whoosh(0.5);
    buzz([12, 30, 12]);
    // land with the chosen segment under the pointer, slightly off-centre for realism
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    const targetMod = -(index * seg) + jitter;
    const current = s.angle;
    const turns = reduced ? 1 : 7 + Math.floor(Math.random() * 2);
    let to = targetMod - TAU * turns;
    while (to > current - TAU * turns) to -= TAU;
    // spin direction: negative angle = clockwise visually under top pointer
    s.from = current;
    s.to = to;
    s.t0 = performance.now();
    s.dur = reduced ? 900 : 5600 + Math.random() * 600;
    s.lastSeg = Math.floor((current + seg / 2) / seg);
    s.spinning = true;
    s.win = -1;
    setSpinning(true);
  }, [landed, reduced, seg]);

  useImperativeHandle(ref, () => ({ spinTo }), [spinTo]);

  // flick gesture
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (spinning || landed || disabled) return;
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || spinning || landed || disabled) return;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    const dt = performance.now() - d.t;
    if (dist > 40 && dt < 600) cb.current.onRequest?.('flick');
    else if (dist < 10) cb.current.onRequest?.('tap');
  };

  return (
    <div className={`wheel ${spinning ? 'is-spinning' : ''} ${landed ? 'is-landed' : ''}`} ref={hostRef}>
      <canvas
        ref={canvasRef}
        className="wheel__canvas"
        role="img"
        aria-label={`Prize wheel with ${n} segments: ${segments.map((s) => `${s.big} ${s.small}`).join(', ')}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
    </div>
  );
});

export default SpinWheel;
export { roundRectPath };
