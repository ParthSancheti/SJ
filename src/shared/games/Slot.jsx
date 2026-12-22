import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { art } from './meta.js';
import RECT from './slotRects.json';

const FRAMES = 11;
const CELLS = 11;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789₹%';
const SPEED = 17; // reel cells per second
const pct = ([x0, y0, x1, y1]) => ({ left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` });
const pad = (w) => { const t = [...w.toUpperCase()].slice(0, CELLS); const l = Math.floor((CELLS - t.length) / 2); return Array.from({ length: CELLS }, (_, i) => t[i - l] ?? ' '); };

/**
 * Jackpot. The lever follows the finger frame by frame and springs back; three reels run and stop one
 * by one while the letters in the sign jumble and lock into the prize. Everyone wins, so the three
 * pictures always match the gift that was issued: no near misses.
 */
export default function Slot({ look, prizes, getGift, onWin, snd, reduced, cta, busyText, label = 'Jackpot' }) {
  const n = prizes.length;
  const [phase, setPhase] = useState('idle'); // idle | spin | won
  const [sign, setSign] = useState(() => pad(label));
  const cab = useRef(null);
  const lever = useRef(null);
  const strips = useRef([]);
  const s = useRef({ p: 0, v: 0, drag: null, fired: false, frame: 0, raf: 0, last: 0 });
  const reels = useRef([0, 1, 2].map((r) => ({ pos: r % n, mode: 'rest' })));
  const alive = useRef(true);
  const timers = useRef([]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); cancelAnimationFrame(s.current.raf); }; }, []);
  const jolt = useCallback((y) => { if (!reduced) cab.current?.animate?.([{ transform: 'none' }, { transform: `translateY(${y}px)` }, { transform: `translateY(${-y * 0.4}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); }, [reduced]);
  const later = (fn, ms) => timers.current.push(setTimeout(() => alive.current && fn(), ms));

  /* each strip shows n * 3 pictures and wraps, whatever the number of prizes */
  const cells = useMemo(() => Array.from({ length: n * 3 + 2 }, (_, i) => prizes[i % n]), [n, prizes]);
  const place = useCallback((r) => {
    const el = strips.current[r];
    if (!el) return;
    const m = ((reels.current[r].pos % n) + n) % n;
    el.style.transform = `translateY(${(-((m + n) / cells.length) * 100).toFixed(3)}%)`;
  }, [cells.length, n]);
  useEffect(() => { [0, 1, 2].forEach(place); }, [place]);

  const setLever = useCallback((p) => {
    const st = s.current;
    st.p = p;
    const f = Math.max(0, Math.min(FRAMES - 1, Math.round(p * (FRAMES - 1))));
    if (f !== st.frame) { if (f > st.frame && !st.fired) { snd.tick(0.2 + p * 0.5); snd.buzz(4); } st.frame = f; }
    if (lever.current) lever.current.style.setProperty('--f', f);
  }, [snd]);

  const fire = useCallback(async () => {
    const st = s.current;
    if (st.fired) return;
    st.fired = true; st.drag = null;
    setPhase('spin'); jolt(7);
    snd.unlock(); snd.thump(3); snd.whoosh(0.6); snd.buzz([30, 20, 14]);
    const giftP = getGift();
    const t0 = performance.now();
    const stops = reduced ? [200, 300, 400] : [1250, 2150, 3450];
    reels.current.forEach((r, i) => { r.mode = 'run'; r.v = 0; r.stop = stops[i]; r.i = i; });
    let idx = 0; let word = null; let locked = 0; let lastSign = 0; let lastTick = 0; let ended = 0;
    giftP.then((g) => { idx = Math.max(0, prizes.findIndex((p) => p.id === g.reward.id)); word = pad(g.reward.sign ?? g.reward.big); });
    let last = t0;
    const step = (now) => {
      if (!alive.current) return;
      const t = now - t0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      reels.current.forEach((r, i) => {
        if (r.mode === 'run') {
          r.v = Math.min(SPEED, r.v + dt * 60); r.pos -= r.v * dt;
          if (t > r.stop && word) {
            // glide the last few pictures into place, a touch past, then settle
            let to = Math.floor(r.pos) - (i === 2 && !reduced ? n + 1 : 2);
            while ((((to % n) + n) % n) !== idx) to -= 1;
            r.from = r.pos; r.to = to; r.t0 = now; r.ms = (2.2 * (r.from - to) / Math.max(6, r.v)) * 1000; r.mode = 'stop';
          }
        } else if (r.mode === 'stop') {
          const k = Math.min(1, (now - r.t0) / r.ms);
          const e = 1 - (1 - k) ** 2.2; const over = Math.sin(k * Math.PI) ** 3 * (k > 0.6 ? 0.16 : 0) * (k - 0.6) * 2.5;
          r.pos = r.from + (r.to - r.from) * e - over;
          if (k >= 1) { r.pos = r.to; r.mode = 'done'; ended += 1; snd.thump(1.4 + i * 0.5); snd.pop(); snd.buzz(18); jolt(3 + i); }
        }
        place(i);
        strips.current[i]?.parentNode.classList.toggle('is-fast', r.mode === 'run' && !reduced);
      });
      if (ended < 3 && now - lastTick > 74) { lastTick = now; snd.tick(0.25); }
      if (now - lastSign > 55) {
        lastSign = now;
        const goal = ended === 3 ? CELLS : Math.min(CELLS - 1, ended * 4 + Math.floor(Math.max(0, t - 400) / 900));
        locked = word ? Math.min(goal, locked + 1) : 0;
        setSign(Array.from({ length: CELLS }, (_, i) => (word && i < locked ? word[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])));
        if (ended === 3 && locked >= CELLS) {
          setPhase('won'); snd.shimmer(1); snd.buzz([30, 40, 30, 40, 60]);
          giftP.then((g) => later(() => onWin(g), reduced ? 1100 : 1500));
          return;
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [getGift, jolt, n, onWin, place, prizes, reduced, snd]);

  /* let go: a damped spring takes the lever home */
  const home = useCallback(() => {
    const st = s.current;
    cancelAnimationFrame(st.raf);
    st.last = performance.now(); st.v = 0;
    const step = (now) => {
      const dt = Math.min(0.03, (now - st.last) / 1000); st.last = now;
      st.v += (-st.p * 210 - st.v * 15) * dt;
      setLever(Math.max(0, st.p + st.v * dt));
      if (Math.abs(st.p) > 0.004 || Math.abs(st.v) > 0.05) st.raf = requestAnimationFrame(step); else setLever(0);
    };
    st.raf = requestAnimationFrame(step);
  }, [setLever]);
  const pull = useCallback(() => {
    const st = s.current;
    if (st.fired || st.auto) return;
    st.auto = true; snd.unlock();
    const t0 = performance.now(); const from = st.p; const ms = reduced ? 1 : 380;
    const step = (now) => { const k = Math.min(1, (now - t0) / ms); setLever(from + (1 - from) * k * k); if (k < 1) st.raf = requestAnimationFrame(step); else { fire(); home(); } };
    st.raf = requestAnimationFrame(step);
  }, [fire, home, reduced, setLever, snd]);

  const down = (e) => {
    const st = s.current;
    if (st.fired || st.auto || e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId); cancelAnimationFrame(st.raf); snd.unlock();
    st.drag = { y: e.clientY, p: st.p, far: 0, h: e.currentTarget.getBoundingClientRect().height * 0.5 };
  };
  const move = (e) => {
    const st = s.current; const d = st.drag;
    if (!d) return;
    const p = Math.max(0, Math.min(1, d.p + (e.clientY - d.y) / d.h)); d.far = Math.max(d.far, Math.abs(e.clientY - d.y));
    setLever(p);
    if (p >= 0.96) { fire(); home(); }
  };
  const up = () => {
    const st = s.current; const d = st.drag;
    if (!d) return;
    st.drag = null;
    if (d.far < 8) pull(); else { if (st.p > 0.55) fire(); home(); }
  };

  return (
    <div className={`gt-slot is-${phase}`}>
      <div className="gt-slot__cab" ref={cab}>
        <img className="gt-slot__img" src={art(look.id, 'slot')} alt="" draggable="false" />
        <p className="gt-slot__sign" style={pct(RECT.sign)} aria-hidden="true">{sign.map((c, i) => <span key={i}>{c}</span>)}</p>
        {RECT.reels.map((r, i) => (
          <div key={r[0]} className="gt-slot__reel" style={pct(r)} aria-hidden="true">
            <div ref={(el) => { strips.current[i] = el; if (el) place(i); }} style={{ height: `${cells.length * 62}%`, '--cells': cells.length }}>
              {cells.map((p, k) => <span key={`${p.id}-${k}`}><img src={p.art} alt="" draggable="false" /></span>)}
            </div>
          </div>
        ))}
        <span className="gt-slot__line" style={{ left: pct(RECT.reels[0]).left, width: `${(RECT.reels[2][2] - RECT.reels[0][0]) * 100}%`, top: `${((RECT.reels[0][1] + RECT.reels[0][3]) / 2) * 100}%` }} aria-hidden="true" />
        <button type="button" className="gt-slot__lever" style={pct(RECT.lever)} ref={lever} aria-label={cta} disabled={phase !== 'idle'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(e) => { if (e.detail === 0) pull(); }}>
          <span style={{ backgroundImage: `url(${art(look.id, 'lever')})` }} />
          {phase === 'idle' ? <i aria-hidden="true"><b /><b /><b /></i> : null}
        </button>
      </div>
      <button type="button" className="gt-go" onClick={pull} disabled={phase !== 'idle'}><span>{phase === 'idle' ? cta : busyText}</span></button>
    </div>
  );
}
