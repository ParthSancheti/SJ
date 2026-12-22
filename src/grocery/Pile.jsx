import { useEffect, useRef } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { cutout, fly, useBasket } from './basket.jsx';

const rnd = (i, n) => { const v = Math.sin((i + 3) * n) * 43758.5453; return v - Math.floor(v); };

/**
 * The whole shop tumbles in and settles. Each product is a real body: tap it and it goes on the list,
 * grab it and throw it. Position-based circles, a few hundred lines less than a physics library.
 */
export default function Pile() {
  const { store } = useKit();
  const { lines, add, step, bySku } = useBasket();
  const box = useRef(null);
  const sim = useRef({ bodies: [], wake: () => {}, dragged: false });
  const items = store.catalogue;

  useEffect(() => {
    const el = box.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = [...el.querySelectorAll('.g-body')];
    let W = 0;
    let H = 0;
    let raf = 0;
    let quiet = 0;
    let visible = true;
    const bodies = nodes.map((node, i) => ({ node, img: node.querySelector('img'), k: 0.92 + rnd(i, 7.13) * 0.2, x: 0, y: 0, px: 0, py: 0, a: (rnd(i, 3.7) - 0.5) * 1.2, va: 0, r: 40, held: false }));

    const size = (drop) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || (w === W && h === H)) return;
      const scale = W ? w / W : 1;
      W = w; H = h;
      const R = Math.max(33, Math.min(86, Math.sqrt((W * H * 0.52) / (bodies.length * Math.PI))));
      bodies.forEach((b, i) => {
        b.r = R * b.k;
        b.node.style.width = b.node.style.height = `${b.r * 2.16}px`;
        if (drop) { b.x = R + rnd(i, 12.9) * (W - 2 * R); b.y = -R - i * R * 0.72; b.px = b.x - (rnd(i, 5.1) - 0.5) * 3; b.py = b.y - 2; }
        else { b.x *= scale; b.px = b.x; }
      });
    };
    const tick = () => {
      const S = 5;
      let move = 0;
      for (let s = 0; s < S; s += 1) {
        for (const b of bodies) {
          if (b.held) continue;
          const vx = (b.x - b.px) * 0.996;
          const vy = (b.y - b.py) * 0.996;
          b.px = b.x; b.py = b.y;
          b.x += vx; b.y += vy + 0.034;
        }
        for (let i = 0; i < bodies.length; i += 1) {
          const p = bodies[i];
          for (let j = i + 1; j < bodies.length; j += 1) {
            const q = bodies[j];
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const min = p.r + q.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min || !d2) continue;
            const d = Math.sqrt(d2);
            const push = ((min - d) / d) * 0.5;
            const wp = p.held ? 0 : q.held ? 2 : 1;
            const wq = q.held ? 0 : p.held ? 2 : 1;
            p.x -= dx * push * wp * 0.9; p.y -= dy * push * wp * 0.9; q.x += dx * push * wq * 0.9; q.y += dy * push * wq * 0.9;
            const spin = ((p.x - p.px) - (q.x - q.px)) / min;
            p.va += spin * 0.06; q.va += spin * 0.06;
          }
          if (p.held) continue;
          if (p.x < p.r) { p.px = p.r + (p.px - p.x) * -0.3; p.x = p.r; } else if (p.x > W - p.r) { p.px = W - p.r + (p.px - p.x) * -0.3; p.x = W - p.r; }
          if (p.y > H - p.r) { const vy = p.y - p.py; p.y = H - p.r; p.py = p.y + vy * 0.24; const vx = p.x - p.px; p.px = p.x - vx * 0.93; p.va += (vx / p.r - p.va) * 0.12; }
        }
      }
      for (const b of bodies) {
        b.va = (b.va - b.a * 0.006) * 0.94;
        b.a += b.va * 2;
        move = Math.max(move, Math.abs(b.x - b.px) + Math.abs(b.y - b.py));
      }
      return move;
    };
    const draw = () => bodies.forEach((b) => {
      const w = b.r * 1.08;
      b.node.style.transform = `translate3d(${(b.x - w).toFixed(1)}px, ${(b.y - w).toFixed(1)}px, 0)`;
      b.img.style.transform = `rotate(${b.a.toFixed(3)}rad)`;
    });
    const loop = () => {
      const m = tick();
      draw();
      quiet = m < 0.05 ? quiet + 1 : 0;
      raf = quiet < 40 && visible ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { quiet = 0; if (!raf && !still && visible) raf = requestAnimationFrame(loop); };

    size(true);
    if (still) { for (let i = 0; i < 700; i += 1) tick(); draw(); } else wake();
    el.dataset.ready = 'true';
    sim.current = { bodies, wake, dragged: false, still };

    const ro = new ResizeObserver(() => { size(false); if (still) { for (let i = 0; i < 300; i += 1) tick(); draw(); } else wake(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    io.observe(el);

    // grab and throw
    let grab = null;
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e) => {
      const i = nodes.indexOf(e.target.closest?.('.g-body'));
      if (i < 0 || still || e.button) return;
      const [x, y] = at(e);
      grab = { b: bodies[i], id: e.pointerId, ox: bodies[i].x - x, oy: bodies[i].y - y, sx: x, sy: y, on: false };
      sim.current.dragged = false;
    };
    const drag = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const [x, y] = at(e);
      if (!grab.on) {
        if (Math.hypot(x - grab.sx, y - grab.sy) < 7) return;
        grab.on = true; grab.b.held = true; sim.current.dragged = true; el.setPointerCapture(e.pointerId); grab.b.node.classList.add('is-held');
      }
      const b = grab.b;
      b.px = b.x; b.py = b.y;
      b.x = Math.min(W - b.r, Math.max(b.r, x + grab.ox)); b.y = Math.min(H - b.r, y + grab.oy);
      wake();
    };
    const up = () => {
      if (!grab) return;
      const b = grab.b;
      if (grab.on) { b.held = false; b.node.classList.remove('is-held'); const c = (v) => Math.max(-9, Math.min(9, v / 3)); b.px = b.x - c(b.x - b.px); b.py = b.y - c(b.y - b.py); setTimeout(() => { sim.current.dragged = false; }, 60); }
      grab = null;
      wake();
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', drag);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', drag); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    };
  }, [items]);

  const tap = (i, p, e) => {
    if (sim.current.dragged) return;
    const inList = lines.some((l) => l.id === p.sku);
    if (inList) step(p.sku, 1);
    else { add(p.sku); fly(e.currentTarget.querySelector('img')); }
    const b = sim.current.bodies[i];
    if (b && !sim.current.still) { b.py = b.y + 2.6; b.px = b.x + (Math.random() - 0.5) * 1.6; b.va += (Math.random() - 0.5) * 0.2; sim.current.wake(); }
  };
  const shake = () => { sim.current.bodies.forEach((b) => { b.py = b.y + 1.6 + Math.random() * 2.2; b.px = b.x + (Math.random() - 0.5) * 4; b.va += (Math.random() - 0.5) * 0.4; }); sim.current.wake(); };

  return (
    <div className="g-pile">
      <div className="g-pile__box" ref={box} role="group" aria-label="Most of the shop. Tap to add to your basket.">
        {items.map((p, i) => {
          const line = lines.find((l) => l.id === p.sku);
          return (
            <button key={p.sku} type="button" className={`g-body ${line ? 'is-in' : ''}`} onClick={(e) => tap(i, p, e)} aria-label={line ? `${p.name}, ${line.qty} in basket. Add more` : `Add ${p.name}, ${p.steps[p.default]}`}>
              <img src={cutout(bySku[p.sku])} alt="" width="200" height="200" draggable="false" />
              <span>{line ? line.qty : p.name}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="g-shake" onClick={shake}><Icon name="spark" size={20} />Hilao</button>
    </div>
  );
}
