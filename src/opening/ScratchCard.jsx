import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, buzz } from '../lib/sfx.js';

/**
 * 24K-foil scratch card. The prize (children) sits underneath; the finger erases a canvas foil.
 * Gold dust follows the finger, the foil "sings" while scratching, and at `threshold`
 * the rest of the foil melts away. Keyboard / one-tap alternative via the reveal button.
 */

function paintFoil(c, w, h, dpr, label) {
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalCompositeOperation = 'source-over';
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, '#A9772F');
  lg.addColorStop(0.22, '#F3DFA9');
  lg.addColorStop(0.42, '#D4A85A');
  lg.addColorStop(0.62, '#F8E7BC');
  lg.addColorStop(0.82, '#B98A3E');
  lg.addColorStop(1, '#E9CB86');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);

  // brushed metal lines
  g.globalAlpha = 0.16;
  for (let i = -h; i < w; i += 3) {
    g.strokeStyle = Math.random() > 0.5 ? '#FFF7DE' : '#7A4F17';
    g.lineWidth = Math.random() * 0.9;
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + h * 0.6, h);
    g.stroke();
  }
  // speckle
  g.globalAlpha = 1;
  const img = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 22;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n * 0.7;
  }
  g.putImageData(img, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  // monogram pattern
  g.globalAlpha = 0.09;
  g.fillStyle = '#5A3510';
  g.font = `600 13px ${getComputedStyle(document.documentElement).getPropertyValue('--go-font-display') || 'serif'}`;
  for (let y = 14; y < h; y += 30) {
    for (let x = (y / 30) % 2 ? 0 : 22; x < w; x += 44) g.fillText('SJ', x, y);
  }
  g.globalAlpha = 1;

  // embossed call to action
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fs = Math.round(Math.min(w * 0.075, 26));
  g.font = `800 ${fs}px ${getComputedStyle(document.documentElement).getPropertyValue('--go-font-body') || 'sans-serif'}`;
  g.fillStyle = 'rgba(255,248,226,0.9)';
  g.fillText(label, w / 2 + 1, h / 2 + 1);
  g.fillStyle = 'rgba(92,56,14,0.78)';
  g.fillText(label, w / 2, h / 2);
  g.font = `600 ${Math.round(fs * 0.5)}px ${getComputedStyle(document.documentElement).getPropertyValue('--go-font-body') || 'sans-serif'}`;
  g.fillStyle = 'rgba(92,56,14,0.6)';
  g.fillText('UNGLI SE GHISIYE  ✦  SCRATCH WITH FINGER', w / 2, h / 2 + fs * 1.05);

  // edge bevel
  g.strokeStyle = 'rgba(255,246,214,0.7)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, w - 2, h - 2);
}

export default function ScratchCard({ children, onStart, onReveal, threshold = 0.48, revealed = false, label = 'Ghisiye aur jeetiye', disabled = false }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const dustRef = useRef(null);
  const st = useRef({ drawing: false, last: null, moves: 0, started: false, done: revealed, dpr: 1, w: 0, h: 0, lastDust: 0, timers: [] });
  const [cleared, setCleared] = useState(revealed);
  const [progress, setProgress] = useState(0);
  const [stylus, setStylus] = useState(null);
  const cb = useRef({ onStart, onReveal });
  cb.current = { onStart, onReveal };

  const paint = useCallback(() => {
    const wrap = wrapRef.current;
    const c = canvasRef.current;
    if (!wrap || !c || st.current.done) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    Object.assign(st.current, { dpr, w, h });
    paintFoil(c, w, h, dpr, label);
  }, [label]);

  useEffect(() => {
    paint();
    document.fonts?.ready?.then(paint);
    const wrap = wrapRef.current;
    const ro = wrap && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      if (!st.current.started && !st.current.done && wrap.clientWidth !== st.current.w) paint();
    }) : null;
    if (ro && wrap) ro.observe(wrap);
    return () => {
      ro?.disconnect();
      st.current.timers.forEach(clearTimeout);
      st.current.timers = [];
    };
  }, [paint]);

  const finish = useCallback(() => {
    if (st.current.done) return;
    st.current.done = true;
    setCleared(true);
    setProgress(1);
    sfx.shimmer(1);
    buzz([14, 30, 18]);
    cb.current.onReveal?.();
  }, []);

  const measure = () => {
    const c = canvasRef.current;
    if (!c) return 0;
    const g = c.getContext('2d', { willReadFrequently: true });
    const { width, height } = c;
    const data = g.getImageData(0, 0, width, height).data;
    let clear = 0;
    let total = 0;
    const step = 12;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        total += 1;
        if (data[(y * width + x) * 4 + 3] < 100) clear += 1;
      }
    }
    return clear / total;
  };

  const spawnDust = (x, y) => {
    const host = dustRef.current;
    if (!host) return;
    const now = performance.now();
    if (now - st.current.lastDust < 35) return;
    st.current.lastDust = now;
    for (let i = 0; i < 3; i += 1) {
      const d = document.createElement('i');
      d.className = 'scratch__dust';
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      d.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}px`);
      d.style.setProperty('--dy', `${20 + Math.random() * 40}px`);
      d.style.setProperty('--s', `${0.5 + Math.random()}`);
      host.appendChild(d);
      const id = setTimeout(() => d.remove(), 700);
      st.current.timers.push(id);
    }
  };

  const scratchAt = (x, y) => {
    const s = st.current;
    const c = canvasRef.current;
    if (!c) return;
    setStylus({ x, y });
    const g = c.getContext('2d');
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(34, s.w * 0.11);
    g.beginPath();
    if (s.last) g.moveTo(s.last.x, s.last.y);
    else g.moveTo(x - 0.1, y - 0.1);
    g.lineTo(x, y);
    g.stroke();
    const dist = s.last ? Math.hypot(x - s.last.x, y - s.last.y) : 0;
    s.last = { x, y };
    sfx.scratch(Math.min(1, dist / 30));
    spawnDust(x, y);
    s.moves += 1;
    if (s.moves % 7 === 0) {
      const p = measure();
      setProgress(p);
      if (p >= threshold) finish();
    }
  };

  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e) => {
    if (st.current.done || disabled) return;
    e.preventDefault();
    sfx.unlock();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    st.current.drawing = true;
    st.current.last = null;
    if (!st.current.started) {
      st.current.started = true;
      cb.current.onStart?.();
    }
    const p = pos(e);
    scratchAt(p.x, p.y);
  };
  const onMove = (e) => {
    if (!st.current.drawing || st.current.done) return;
    const p = pos(e);
    scratchAt(p.x, p.y);
  };
  const onUp = () => {
    st.current.drawing = false;
    st.current.last = null;
    setStylus(null);
    if (!st.current.done) {
      const p = measure();
      setProgress(p);
      if (p >= threshold) finish();
    }
  };

  const revealAll = () => {
    if (!st.current.started) {
      st.current.started = true;
      cb.current.onStart?.();
    }
    sfx.unlock();
    finish();
  };

  return (
    <div className={`scratch ${cleared ? 'is-cleared' : ''} ${progress > 0 ? 'is-started' : ''}`}>
      <div className="scratch__card" ref={wrapRef}>
        <div className="scratch__prize">{children}</div>
        <canvas
          ref={canvasRef}
          className="scratch__foil"
          aria-hidden="true"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <span className="scratch__sheen" aria-hidden="true" />
        <span className="scratch__dusthost" ref={dustRef} aria-hidden="true" />
        {stylus && !cleared ? (
          <span className="scratch__coin" style={{ left: `${stylus.x}px`, top: `${stylus.y}px` }} aria-hidden="true" />
        ) : null}
      </div>
      <div className="scratch__meta">
        <div className="scratch__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Foil removed">
          <span style={{ transform: `scaleX(${Math.min(1, progress / threshold)})` }} />
        </div>
        {!cleared ? (
          <button type="button" className="go-link" onClick={revealAll} disabled={disabled}>
            Ek tap mein kholiye
          </button>
        ) : null}
      </div>
    </div>
  );
}
