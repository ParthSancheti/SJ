import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { art, wheelOrder } from './meta.js';

const TAU = Math.PI * 2;
const deg = (r) => (r * 180) / Math.PI;
const at = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;

/**
 * A wheel bigger than the phone. It rises from the bottom edge so the slice under the pointer is
 * upright and large, its prize is spelled out above, and the hub sits under the thumb.
 * It turns with the finger one to one; a flick hands its real speed to the spin.
 * The slice is decided before the spin; the wheel only travels to it.
 */
export default function Wheel({ look, prizes, order, getGift, onWin, snd, reduced, cta, busyText }) {
  const slices = useMemo(() => wheelOrder(prizes, order), [prizes, order]);
  const n = slices.length;
  const seg = TAU / n;
  const face = useRef(null);
  const flap = useRef(null);
  const wrap = useRef(null);
  const st = useRef({ a: 0, v: 0, drift: true, spin: null, last: 0, seg: 0, f: 0, fv: 0, drag: null });
  const [now, setNow] = useState(0);
  const [phase, setPhase] = useState('idle'); // idle | spin | won
  const alive = useRef(true);
  const timer = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); }; }, []);

  useEffect(() => {
    let raf;
    const step = (t) => {
      const s = st.current;
      const dt = Math.min(0.05, (t - (s.last || t)) / 1000);
      s.last = t;
      const before = s.a;
      if (s.spin?.to !== undefined) {
        const k = Math.min(1, (t - s.spin.t0) / s.spin.ms);
        s.a = s.spin.from + (s.spin.to - s.spin.from) * (1 - (1 - k) ** 4);
        if (k >= 1) { const g = s.spin.gift; s.spin = { done: true }; setPhase('won'); snd.shimmer(0.7); snd.buzz([20, 40, 40]); timer.current = setTimeout(() => alive.current && onWin(g), reduced ? 900 : 1150); }
      } else if (s.spin && !s.spin.done) s.a += s.spin.v * dt; // waiting for the gift: hold speed
      else if (!s.drag && !s.spin) {
        if (Math.abs(s.v) > 0.05) { s.a += s.v * dt; s.v *= Math.exp(-dt * 1.6); } else if (s.drift && !reduced) s.a += 0.1 * dt;
      }
      const cross = Math.floor((s.a + seg / 2) / seg);
      if (cross !== s.seg) {
        s.seg = cross;
        const speed = Math.min(1, Math.abs(s.a - before) / Math.max(dt, 0.001) / 16);
        if (s.spin || s.drag || Math.abs(s.v) > 0.05) { snd.tick(speed); if (speed < 0.5) snd.buzz(5); s.fv += (s.a > before ? 1 : -1) * (5 + speed * 7); }
        setNow((((-cross % n) + n) % n));
      }
      s.fv += (-s.f * 420 - s.fv * 15) * dt; s.f = Math.max(-0.55, Math.min(0.55, s.f + s.fv * dt));
      if (face.current) face.current.style.transform = `rotate(${deg(s.a).toFixed(3)}deg)`;
      if (flap.current) flap.current.style.transform = `rotate(${deg(s.f).toFixed(2)}deg)`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n, seg, onWin, reduced, snd]);

  const spin = useCallback(async (v0 = 13) => {
    const s = st.current;
    if (s.spin) return;
    const dir = v0 < 0 ? -1 : 1;
    const v = Math.min(22, Math.max(10, Math.abs(v0)));
    s.spin = { v: v * dir }; s.drag = null;
    setPhase('spin');
    snd.unlock(); snd.whoosh(0.5); snd.buzz([10, 24, 10]);
    const gift = await getGift();
    if (!alive.current) return;
    const own = slices.map((p, i) => (p.id === gift.reward.id ? i : -1)).filter((i) => i >= 0);
    const pick = own[Math.floor(Math.random() * own.length)] ?? 0;
    const rest = -pick * seg + (Math.random() - 0.5) * seg * 0.5;
    // travel in the flick's own direction, at least two and a half turns, landing exactly on the slice
    let to = rest + Math.ceil((s.a - rest) / TAU) * TAU;
    if (dir < 0) to -= TAU;
    const least = reduced ? 0.5 : 2.5;
    while (Math.abs(to - s.a) < least * TAU) to += dir * TAU;
    s.spin = { from: s.a, to, t0: performance.now(), ms: reduced ? 700 : Math.min(7600, (4 * Math.abs(to - s.a) / v) * 1000), gift };
  }, [getGift, reduced, seg, slices, snd]);

  /* finger on the wheel */
  const angle = (e) => { const r = wrap.current.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))); };
  const down = (e) => {
    const s = st.current;
    if (s.spin || e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    snd.unlock();
    s.drift = false; s.v = 0; s.drag = { p: angle(e), t: performance.now(), log: [] };
  };
  const move = (e) => {
    const s = st.current;
    if (!s.drag) return;
    const p = angle(e); let d = p - s.drag.p; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    const t = performance.now();
    s.a += d; s.drag.log.push([t, d]); s.drag.log = s.drag.log.filter((x) => t - x[0] < 110); s.drag.p = p;
  };
  const up = () => {
    const s = st.current;
    if (!s.drag) return;
    const log = s.drag.log; const t = performance.now();
    const v = log.length > 1 ? (log.reduce((q, x) => q + x[1], 0) / Math.max(24, t - log[0][0])) * 1000 : 0;
    s.drag = null;
    if (Math.abs(v) > 2.6) spin(v * 1.5); else s.v = v;
  };

  const p = slices[now] ?? slices[0];
  return (
    <div className={`gt-wheel is-${phase}`} style={{ '--n': n }}>
      <p className="gt-wheel__say" aria-live={phase === 'won' ? 'assertive' : 'off'}><strong key={p.id}>{p.big}</strong><span>{p.small}</span></p>
      <div className="gt-wheel__disc" ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg ref={face} className="gt-wheel__face" viewBox="-500 -500 1000 1000" role="img" aria-label={`Prize wheel: ${prizes.map((x) => x.title).join(', ')}`}>
          {slices.map((x, i) => {
            const [bg, ink] = look.seg[i % look.seg.length];
            const last = i === n - 1 && n % look.seg.length === 1 ? look.seg[2] : null;
            const wide = x.big.length > 6;
            return (
              <g key={`${x.id}-${i}`} transform={`rotate(${(360 / n) * i})`} className={phase === 'won' ? (i === now ? 'is-win' : 'is-out') : ''}>
                <path d={`M0 0L${at(500, -seg / 2)}A500 500 0 0 1 ${at(500, seg / 2)}Z`} fill={last ? last[0] : bg} />
                <text y="-392" className="gt-wheel__big" fill={last ? last[1] : ink} style={{ fontSize: wide ? 60 : 78 }}>{x.big}</text>
                <text y="-352" className="gt-wheel__small" fill={last ? last[1] : ink}>{x.small}</text>
                <image href={x.art} x="-62" y="-334" width="124" height="124" />
              </g>
            );
          })}
          {slices.map((x, i) => <circle key={`p${x.id}-${i}`} r="10" fill={look.main} stroke={look.floor} strokeWidth="3" transform={`rotate(${(360 / n) * (i + 0.5)}) translate(0 -482)`} />)}
        </svg>
        <img className="gt-wheel__rim" src={art(look.id, 'rim')} alt="" draggable="false" />
      </div>
      <span className="gt-wheel__ptr"><img ref={flap} src={art(look.id, 'pointer')} alt="" draggable="false" /></span>
      <button type="button" className="gt-wheel__hub" onClick={() => spin()} disabled={phase !== 'idle'} style={{ backgroundImage: `url(${art(look.id, 'hub')})` }}><span>{phase === 'idle' ? cta : <span className="gt-sr">{busyText}</span>}</span></button>
    </div>
  );
}
