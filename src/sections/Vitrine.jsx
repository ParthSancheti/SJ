import { useMemo, useRef, useState } from 'react';
import Icon from '../components/ui/Icon.jsx';
import HeartToggle from '../components/ui/HeartToggle.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { productEnquiryLink } from '../lib/whatsapp.js';

const Glint = ({ x, y, s, d }) => <svg className="vt-glint" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `${d}s` }} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.9 8 3.900 11 12 12-8.100 1-11.100 4-12 12-.900-8-3.900-11-12-12 8.100-1 11.100-4 12-12z" /></svg>;

/**
 * One velvet podium, the whole collection. Swipe, arrow or tap a thumbnail and the next piece takes the
 * light; a sheen crosses it as it lands, and follows the pointer on desktop. Uses the real cut-outs.
 */
export default function Vitrine({ id = 'collection', title = 'Pehli jhalak', showAll = true, headingId }) {
  const { store, ui, openQuickView, goToFullCollection } = useApp();
  const pieces = useMemo(() => {
    const first = store.specialEdition?.signatureSkus ?? [];
    const rank = (p) => { const i = first.indexOf(p.sku); return i < 0 ? 100 + p.sortOrder : i; };
    return [...store.catalogue].sort((a, b) => rank(a) - rank(b));
  }, [store]);
  const [at, setAt] = useState(0);
  const stage = useRef(null);
  const rail = useRef(null);
  const swipe = useRef(null);
  const go = (n) => {
    const next = (n + pieces.length) % pieces.length;
    haptic('light');
    setAt(next);
    const thumb = rail.current?.children[next];
    if (thumb) rail.current.scrollTo({ left: thumb.offsetLeft - rail.current.clientWidth / 2 + thumb.clientWidth / 2, behavior: 'smooth' });
  };
  const p = pieces[at];
  const stone = p.stones?.[0];
  const facts = [p.purityTag, p.weightApprox, stone?.caratApprox ? `${stone.caratApprox} ${stone.kind}` : null].filter(Boolean);
  const heading = headingId ?? `${id}-title`;

  return (
    <section
      id={id} tabIndex={-1} className="vt" aria-labelledby={heading} aria-roledescription="carousel" ref={stage}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') stage.current.style.setProperty('--mx', (e.clientX / window.innerWidth).toFixed(3)); }}
      onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const s = swipe.current; swipe.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) < 6 && e.target.closest('.vt__piece.is-on')) { openQuickView(p.sku); return; }
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.3) go(at + (dx < 0 ? 1 : -1));
      }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); }}
    >
      <picture className="vt__bg" aria-hidden="true"><source media="(max-width: 899px)" srcSet="/assets/vitrine/stage-860.webp" /><img src="/assets/vitrine/stage-1536.webp" alt="" loading="lazy" /></picture>
      <h2 id={heading} className="vt__title">{title}</h2>

      <div className="vt__pieces" aria-hidden="true">
        {pieces.map((x, i) => {
          let d = i - at;
          if (d > pieces.length / 2) d -= pieces.length;
          if (d < -pieces.length / 2) d += pieces.length;
          if (Math.abs(d) > 2) return null;
          return (
            <div key={x.sku} className={`vt__piece ${d === 0 ? 'is-on' : d < 0 ? 'is-past' : ''}`} style={{ '--o': d, '--od': Math.abs(d) }}>
              <img src={x.image.src} srcSet={`${x.image.srcSmall} 400w, ${x.image.src} 800w`} sizes="(min-width: 900px) 480px, 76vw" alt="" draggable="false" />
              {d === 0 ? <><i className="vt__sheen" style={{ '--img': `url(${x.image.src})` }} /><Glint x={34} y={18} s={13} d={0.5} /><Glint x={62} y={36} s={8} d={1.3} /><Glint x={46} y={58} s={10} d={2.2} /></> : null}
            </div>
          );
        })}
      </div>

      <button type="button" className="vt__nav vt__nav--prev" onClick={() => go(at - 1)} aria-label="Pichhla piece"><Icon name="arrowRight" size={24} /></button>
      <button type="button" className="vt__nav vt__nav--next" onClick={() => go(at + 1)} aria-label="Agla piece"><Icon name="arrowRight" size={24} /></button>

      <div className="vt__info" key={p.sku} aria-live="polite">
        <h3>{p.name}</h3>
        <ul>{facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <p>{p.craftNote}</p>
      </div>
      <div className="vt__act">
        <a className="btn btn--gold btn--lg" href={productEnquiryLink(store, p)} target="_blank" rel="noopener noreferrer" onClick={() => haptic('light')}><Icon name="whatsapp" size={20} /><span className="btn__label">Rate poochho</span></a>
        <button type="button" className="vt__more" onClick={() => { haptic('medium'); openQuickView(p.sku); }}>Details</button>
        <HeartToggle product={p} className="vt__heart" />
      </div>

      <div className="vt__rail" ref={rail} role="group" aria-label="Saare pieces">
        {pieces.map((x, i) => <button key={x.sku} type="button" className={i === at ? 'is-on' : ''} aria-label={x.name} aria-current={i === at ? 'true' : undefined} onClick={() => go(i)}><img src={x.image.srcSmall} alt="" width="64" height="64" loading="lazy" /></button>)}
        {showAll ? <button type="button" className="vt__all" onClick={goToFullCollection}>Poora collection dekhiye</button> : null}
      </div>
    </section>
  );
}
