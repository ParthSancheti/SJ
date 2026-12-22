import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact } from '../shared/kit/ui.jsx';
import { atHour, clock, daySky, nightness, simulateDay } from './solarMath.js';

const START = 5;
const END = 23;
const PEAK = 2.7;
const X = (h) => ((h - START) / (END - START)) * 1000;
const Y = (kw) => 96 - (kw / PEAK) * 88;
const line = (rows, key) => rows.map((r, i) => `${i ? 'L' : 'M'}${X(r.h).toFixed(1)} ${Y(r[key]).toFixed(1)}`).join('');

// a fixed random sky, so the stars never line up in rows
const STARS = Array.from({ length: 90 }, (_, i) => { const r = (n) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); }; return [r(12.9898) * 1440, r(78.233) ** 1.4 * 520, 0.5 + r(37.719) ** 3 * 1.5, 0.35 + r(4.1414) * 0.65]; });

/** Current moving along a cable on the house. `v` is kW; the sign sets the direction. */
function Flow({ d, v, tone }) {
  if (Math.abs(v) < 0.06) return null;
  return <g className={`s-flow s-flow--${tone}`} style={{ '--speed': `${(1.5 - Math.min(1, Math.abs(v) / 2.4)).toFixed(2)}s`, '--dir': v > 0 ? 'normal' : 'reverse' }}><path className="s-flow__bed" d={d} /><path className="s-flow__run" d={d} /></g>;
}

/**
 * One home, one day. Moving the time re-lights the sky and the house (day and night renders cross-fade),
 * and every reading comes from the same simulation, so the numbers always agree.
 */
export default function SunHero() {
  const { store, goToSection, themeData } = useKit();
  const h = store.hero;
  const rows = useMemo(() => simulateDay(h.demoKw), [h.demoKw]);
  const sunLine = useMemo(() => line(rows, 'sun'), [rows]);
  const loadLine = useMemo(() => line(rows, 'load'), [rows]);
  // the opening theme runs the day from dawn to noon; any other theme is a time of day, so it goes there
  const opened = useRef(themeData.id);
  const moved = useRef(false);
  if (themeData.id !== opened.current) moved.current = true;
  const target = !moved.current && themeData.id === store.defaultTheme ? 13 : themeData.hour;
  const [hour, setHour] = useState(target);
  const held = useRef(false);
  const from = useRef(5.6);

  useEffect(() => {
    held.current = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setHour(target); return undefined; }
    let raf;
    const start = from.current;
    const t0 = performance.now();
    const step = (now) => {
      if (held.current) return;
      const k = Math.min(1, (now - t0) / 3000);
      from.current = start + (target - start) * (1 - (1 - k) ** 3);
      setHour(from.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  // the floating bars borrow the night sky only while this hero is on screen
  const root = useRef(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: '-70px 0px 0px' });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  const set = (v) => { held.current = true; from.current = v; setHour(v); };

  const now = atHour(rows, hour);
  const sky = daySky(hour);
  const night = nightness(hour);
  const sunK = Math.min(1, Math.max(0, (hour - 6.2) / 12.2));
  const up = Math.sin(Math.PI * sunK);
  const state = now.sun > now.load ? 'Ghar apni bijli par' : now.bat < -0.05 ? 'Battery par, grid band' : now.sun > 0.15 ? 'Chhat aur grid, dono' : 'Grid se bijli';
  const jump = [['Subah', 8], ['Dupar', 13], ['Sham', 18.25], ['Raat', 21]];
  const dark = hour < 12 ? hour < 5.85 : hour > 17.9;

  return (
    <section ref={root} className={`s-hero ${dark ? 'is-night' : ''} ${seen ? 'is-seen' : ''}`} id="top" tabIndex={-1} aria-labelledby="s-title" style={{ '--sky-a': sky.top, '--sky-b': sky.low, '--night': night, '--sx': `${6 + 88 * sunK}%`, '--sy': `${58 - 50 * up}%`, '--up': up }}>
      <svg className="s-stars" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{STARS.map(([x, y, r, o]) => <circle key={`${x}`} cx={x} cy={y} r={r} opacity={o} />)}</svg>
      <span className="s-orb" aria-hidden="true" />
      <div className="s-hero__in">
        <div className="s-hero__copy">
          <h1 id="s-title">{h.title.map((t) => <span key={t}>{t}</span>)}</h1>
          <p>{h.line}</p>
          <div className="s-hero__cta">
            <button type="button" className="k-btn s-btn-gold k-btn--lg" onClick={() => goToSection('calculator')}>Mera plan banao</button>
            <Contact className="k-btn s-btn-glass k-btn--lg" from="hero" template="survey">Free survey</Contact>
          </div>
        </div>

        <div className="s-scene">
          <img className="s-scene__day" src={h.image.day} alt={h.image.alt} width="1024" height="890" fetchpriority="high" />
          <img className="s-scene__night" src={h.image.night} alt="" width="1024" height="890" />
          <svg className="s-wires" viewBox="0 0 1024 890" aria-hidden="true">
            <Flow tone="sun" v={now.sun} d="M806 96 C 870 100 898 170 898 298" />
            <Flow tone="bat" v={now.bat} d="M903 378 V 420 C 903 450 862 458 836 440" />
            <Flow tone="home" v={now.load} d="M884 378 C 872 500 700 470 590 530" />
            <Flow tone="grid" v={-now.grid} d="M914 378 C 932 480 948 560 1004 628" />
          </svg>
          <p className="s-w s-w--sun" data-off={now.sun < 0.05}><Icon name="panel" size={22} /><span><b>{now.sun.toFixed(1)} kW</b>Chhat</span></p>
          <p className="s-w s-w--bat"><span className="s-cell" style={{ '--soc': now.soc }} aria-hidden="true" /><span><b>{Math.round(now.soc * 100)}%</b>{now.bat > 0.05 ? 'Battery bhar rahi' : now.bat < -0.05 ? 'Battery chal rahi' : 'Battery'}</span></p>
          <p className="s-w s-w--home"><Icon name="home" size={22} /><span><b>{now.load.toFixed(1)} kW</b>Ghar</span></p>
        </div>

        <div className="s-time">
          <div className="s-time__now"><strong>{clock(hour)}</strong><span>{state}</span></div>
          <div className="s-graph" style={{ '--k': (hour - START) / (END - START) }}>
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="s-graph__sun" d={`${sunLine}L1000 96L0 96Z`} /><path className="s-graph__load" d={loadLine} />
            </svg>
            <span className="s-graph__pin" aria-hidden="true"><i><Icon name={dark ? 'moon' : 'sun'} size={20} /></i></span>
            <input type="range" min={START} max={END} step={0.25} value={hour} onChange={(e) => set(Number(e.target.value))} aria-label="Time of day" aria-valuetext={`${clock(hour)}. ${state}. Roof ${now.sun.toFixed(1)} kilowatts, home ${now.load.toFixed(1)}, battery ${Math.round(now.soc * 100)} percent`} />
          </div>
          <div className="s-time__made"><strong>{now.made.toFixed(1)}</strong><span>units bane aaj</span></div>
          <div className="s-time__jump" role="group" aria-label="Jump to a time">
            {jump.map(([l, v]) => <button key={l} type="button" className={Math.abs(hour - v) < 1.2 ? 'is-on' : ''} onClick={() => set(v)}>{l}</button>)}
          </div>
          <p className="s-hero__note"><span className="is-sun">Chhat ka output</span><span className="is-load">Ghar ka load</span>Demo: 3 kW roof, 5 kWh battery, clear winter day.</p>
        </div>
      </div>
    </section>
  );
}
