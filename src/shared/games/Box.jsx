import { useCallback, useEffect, useRef, useState } from 'react';
import { art } from './meta.js';

const HOLD = 0.52; // charge per second while held
const TAP = 0.34; // charge per press, so three quick taps also open it

/**
 * Lucky Box. Press and hold (or tap three times): the box strains, light leaks out from under the lid,
 * then the lid flies off and the prize rises from inside. Three stacked renders make the depth:
 * inside, prize, front walls.
 */
export default function Box({ look, getGift, onWin, snd, reduced, cta, busyText }) {
  const root = useRef(null);
  const s = useRef({ c: 0, hold: false, rest: 0, raf: 0, last: 0, open: false, beat: 0 });
  const [phase, setPhase] = useState('idle'); // idle | open
  const [prize, setPrize] = useState(null);
  const gift = useRef(null);
  const timers = useRef([]);
  useEffect(() => () => { cancelAnimationFrame(s.current.raf); timers.current.forEach(clearTimeout); }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const burst = useCallback(async () => {
    const st = s.current;
    if (st.open) return;
    st.open = true;
    const g = await (gift.current ??= getGift());
    setPrize(g.reward);
    snd.pop(); snd.whoosh(0.7); snd.buzz([24, 30, 60]);
    setPhase('open');
    later(() => snd.shimmer(1), 160);
    later(() => onWin(g), reduced ? 1000 : 1750);
  }, [getGift, onWin, reduced, snd]);

  const loop = useCallback((now) => {
    const st = s.current;
    const dt = Math.min(0.2, (now - st.last) / 1000); // real time, so slow phones charge as fast as quick ones
    st.last = now;
    if (st.hold) st.c += HOLD * dt;
    else if (now > st.rest) st.c = Math.max(0, st.c - dt * 0.35);
    const c = Math.min(1, st.c);
    const el = root.current;
    if (el) {
      const shake = reduced ? 0 : c * c;
      el.style.setProperty('--c', c.toFixed(3));
      el.style.setProperty('--sx', `${(Math.sin(now / 19) * 5 * shake).toFixed(2)}px`);
      el.style.setProperty('--sr', `${(Math.sin(now / 27) * 2.4 * shake).toFixed(2)}deg`);
      el.style.setProperty('--lr', `${(Math.sin(now / 15) * 3 * shake).toFixed(2)}deg`);
    }
    if (st.hold && now - st.beat > 260 - 150 * c) { st.beat = now; snd.thump(1 + c * 2); snd.buzz(6 + Math.round(c * 14)); }
    if (st.c >= 1) { st.hold = false; burst(); return; }
    if (st.hold || st.c > 0) st.raf = requestAnimationFrame(loop);
    else st.raf = 0;
  }, [burst, reduced, snd]);

  const press = () => {
    const st = s.current;
    if (st.open || st.hold) return;
    snd.unlock();
    gift.current ??= getGift();
    st.hold = true; st.c += TAP; st.last = performance.now(); st.beat = st.last;
    snd.thump(1 + st.c * 2); snd.buzz(12);
    if (!st.raf) st.raf = requestAnimationFrame(loop);
  };
  const release = () => { const st = s.current; st.hold = false; st.rest = performance.now() + 650; };

  const hold = {
    onPointerDown: (e) => { if (e.button) return; e.currentTarget.setPointerCapture?.(e.pointerId); press(); },
    onPointerUp: release, onPointerCancel: release,
    onContextMenu: (e) => e.preventDefault(),
  };
  return (
    <div className={`gt-box is-${phase}`} ref={root}>
      <div className="gt-box__stage" {...hold}>
        <div className="gt-box__body">
          <span className="gt-box__shadow" />
          <img className="gt-box__layer" src={art(look.id, 'box-back')} alt="" draggable="false" />
          <span className="gt-box__light" />
          {prize ? <img className="gt-box__prize" src={prize.art} alt="" /> : null}
          <img className="gt-box__layer" src={art(look.id, 'box-front')} alt="" draggable="false" />
          <span className="gt-box__leak" />
          <img className="gt-box__layer gt-box__lid" src={art(look.id, 'box-lid')} alt="" draggable="false" />
        </div>
      </div>
      <button
        type="button" className="gt-go gt-go--hold" disabled={phase === 'open'} {...hold}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(); } }}
        onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') release(); }}
        onClick={(e) => { if (e.detail === 0 && !s.current.hold && s.current.c === 0) burst(); }}
      >
        <i aria-hidden="true" /><span>{phase === 'open' ? busyText : cta}</span>
      </button>
    </div>
  );
}
