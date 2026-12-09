import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

/**
 * Benefit Wheel: flat, calm canvas wheel in theme colours.
 * Soft tick per segment (only if sound is on), gentle 4.2s deceleration, the winning
 * segment outlines itself. The result is decided before the spin; the wheel only animates.
 */
const TAU = Math.PI * 2;
const ease = (x) => 1 - (1 - x) ** 3;

function cssVar(name, fallback) {
  const v = getComputedStyle(document.querySelector('.m-app') ?? document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

const MedWheel = forwardRef(function MedWheel({ segments, onLand, onTick, reduced }, ref) {
  const host = useRef(null);
  const canvas = useRef(null);
  const st = useRef({ angle: 0, spinning: false, from: 0, to: 0, t0: 0, dur: 4200, last: 0, win: -1, size: 300, dpr: 1, colors: null });
  const [busy, setBusy] = useState(false);
  const cb = useRef({ onLand, onTick });
  cb.current = { onLand, onTick };
  const n = segments.length;
  const seg = TAU / n;

  const paint = useCallback(() => {
    const c = canvas.current;
    const s = st.current;
    if (!c || !s.colors) return;
    const g = c.getContext('2d');
    const { size, dpr, colors } = s;
    const cx = size / 2;
    const R = size / 2 - 10;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);

    g.fillStyle = colors.line;
    g.beginPath();
    g.arc(cx, cx, R + 8, 0, TAU);
    g.fill();
    g.fillStyle = colors.surface;
    g.beginPath();
    g.arc(cx, cx, R + 5, 0, TAU);
    g.fill();

    g.save();
    g.translate(cx, cx);
    g.rotate(s.angle);
    for (let i = 0; i < n; i += 1) {
      const a0 = -Math.PI / 2 + i * seg - seg / 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, a0, a0 + seg);
      g.closePath();
      const dark = i % 2 === 0;
      g.fillStyle = dark ? colors.brand : colors.soft;
      g.fill();
      g.strokeStyle = colors.surface;
      g.lineWidth = 2;
      g.stroke();
      if (s.win === i) {
        g.lineWidth = 5;
        g.strokeStyle = colors.accent;
        g.stroke();
      }
      g.save();
      g.rotate(a0 + seg / 2);
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillStyle = dark ? colors.brandInk : colors.ink;
      g.font = `700 ${Math.round(size * 0.058)}px ${colors.font}`;
      g.fillText(segments[i].big, R - 14, -size * 0.018);
      g.font = `500 ${Math.round(size * 0.033)}px ${colors.font}`;
      g.fillText(segments[i].small, R - 14, size * 0.03);
      g.restore();
    }
    g.restore();

    // hub
    g.fillStyle = colors.surface;
    g.beginPath();
    g.arc(cx, cx, size * 0.13, 0, TAU);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = colors.line;
    g.stroke();

    // pointer
    g.fillStyle = colors.ink;
    g.beginPath();
    g.moveTo(cx - 12, 2);
    g.lineTo(cx + 12, 2);
    g.lineTo(cx, 28);
    g.closePath();
    g.fill();
  }, [n, seg, segments]);

  useEffect(() => {
    const build = () => {
      const h = host.current;
      const c = canvas.current;
      if (!h || !c) return;
      const size = Math.max(240, Math.min(h.clientWidth, 380));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      c.width = size * dpr;
      c.height = size * dpr;
      c.style.width = `${size}px`;
      c.style.height = `${size}px`;
      st.current.size = size;
      st.current.dpr = dpr;
      st.current.colors = {
        brand: cssVar('--m-brand', '#0B4F4A'),
        brandInk: cssVar('--m-brand-ink', '#fff'),
        soft: cssVar('--m-brand-soft', '#E3EFEC'),
        ink: cssVar('--m-ink', '#111'),
        surface: cssVar('--m-surface', '#fff'),
        line: cssVar('--m-line', '#ddd'),
        accent: cssVar('--m-accent', '#C2412D'),
        font: cssVar('--m-font', 'system-ui'),
      };
      paint();
    };
    build();
    document.fonts?.ready?.then(build);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(build) : null;
    ro?.observe(host.current);
    return () => ro?.disconnect();
  }, [paint]);

  useEffect(() => {
    let raf = 0;
    const loop = (now) => {
      const s = st.current;
      if (s.spinning) {
        const p = Math.min(1, (now - s.t0) / s.dur);
        s.angle = s.from + (s.to - s.from) * ease(p);
        const k = Math.floor((s.angle + seg / 2) / seg);
        if (k !== s.last) {
          s.last = k;
          cb.current.onTick?.(1 - p);
        }
        if (p >= 1) {
          s.spinning = false;
          s.win = ((Math.round(-s.angle / seg) % n) + n) % n;
          setBusy(false);
          cb.current.onLand?.(s.win);
        }
        paint();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paint, seg, n]);

  useImperativeHandle(ref, () => ({
    spinTo(index) {
      const s = st.current;
      if (s.spinning) return;
      const target = -(index * seg) + (Math.random() - 0.5) * seg * 0.5;
      const turns = reduced ? 1 : 5;
      let to = target - TAU * turns;
      while (to > s.angle - TAU * turns) to -= TAU;
      Object.assign(s, { from: s.angle, to, t0: performance.now(), dur: reduced ? 700 : 4200, spinning: true, win: -1, last: Math.floor((s.angle + seg / 2) / seg) });
      setBusy(true);
    },
  }), [seg, reduced]);

  return (
    <div className={`m-wheel ${busy ? 'is-busy' : ''}`} ref={host}>
      <canvas ref={canvas} role="img" aria-label={`Benefit wheel: ${segments.map((s) => `${s.big} ${s.small}`).join(', ')}`} />
    </div>
  );
});

export default MedWheel;
