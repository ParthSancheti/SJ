import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact, OfferActions } from '../shared/kit/ui.jsx';
import { ReelTile, ReelVideo, viewsOf } from './Reel.jsx';

/** The light frames he was photographed in, carried out of the picture and across the page. */
const Tunnel = () => (
  <svg className="i-tunnel" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => <path key={i} style={{ '--i': i }} d={`M${500 - 620 + i * 104} 1080 L500 ${-60 + i * 142} L${500 + 620 - i * 104} 1080`} />)}
  </svg>
);

/** Letters widen near the pointer: Archivo's width axis doing the acting. */
function Stretch({ text, className }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return undefined;
    const hero = ref.current.closest('.i-hero');
    const kids = [...ref.current.children];
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => kids.forEach((k) => {
        const r = k.getBoundingClientRect();
        const d = Math.min(1, Math.abs(e.clientX - r.left - r.width / 2) / 420);
        k.style.setProperty('--w', (62 + 34 * (1 - d) ** 2).toFixed(1));
      }));
    };
    const out = () => kids.forEach((k) => k.style.setProperty('--w', 62));
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', out);
    return () => { cancelAnimationFrame(raf); hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', out); };
  }, []);
  return <span className={className} ref={ref} aria-hidden="true">{[...text].map((c, i) => <i key={i} style={{ '--d': `${i * 45}ms` }}>{c}</i>)}</span>;
}

export function Hero() {
  const { store, goToSection } = useKit();
  const h = store.hero;
  const f = store.facts;
  const clips = store.catalogue.filter((r) => r.video);
  return (
    <section className="i-hero" id="top" tabIndex={-1} aria-labelledby="i-name">
      <Tunnel />
      <h1 id="i-name" className="k-sr">{h.first} {h.last}</h1>
      <Stretch text={h.first} className="i-name i-name--back" />
      <img className="i-man" src={h.image.cut} srcSet={`${h.image.cutSmall} 640w, ${h.image.cut} 1100w`} sizes="(min-width: 900px) 620px, 112vw" alt={h.image.alt} width="1100" height="1800" fetchpriority="high" />
      <Stretch text={h.last} className="i-name i-name--front" />
      <div className="i-peek i-peek--l" aria-hidden="true"><ReelVideo reel={clips[0]} quiet /></div>
      <div className="i-peek i-peek--r" aria-hidden="true"><ReelVideo reel={clips[1]} quiet /></div>
      <p className="i-stat i-stat--a"><b>{f.items[0].value}</b>{f.items[0].label}</p>
      <p className="i-stat i-stat--b"><b>{f.items[2].value}</b>{f.items[2].label}</p>
      <div className="i-hero__foot">
        <p>{h.line}</p>
        <div className="i-hero__cta">
          <Contact className="k-btn k-btn--main k-btn--lg" from="hero">Collab ke liye DM</Contact>
          <button type="button" className="k-btn i-btn-glass k-btn--lg" onClick={() => goToSection('reels')}><Icon name="play" size={20} />Reels dekho</button>
        </div>
      </div>
    </section>
  );
}

export function Reels({ limit }) {
  const { store, category, setCategory, setMode } = useKit();
  const all = store.catalogue;
  const list = useMemo(() => {
    const l = category === 'all' ? all : all.filter((r) => r.category === category);
    return limit ? l.slice(0, limit) : l;
  }, [all, category, limit]);
  const total = Math.floor(all.reduce((n, r) => n + viewsOf(r.views), 0) / 1e5) / 10;
  const f = store.facts;
  return (
    <section className="k-section" id="reels" tabIndex={-1} aria-labelledby="reels-title">
      <div className="k-wrap">
        <header className="i-reels__head">
          <h2 id="reels-title" className="i-giant">{all.length} dukan.<br />{total}M+ views.</h2>
          <p className="k-lead">Jitne zyada views, utna bada tile. Tap karo, reel Instagram par khulegi.</p>
        </header>
        <div className="i-pills i-pills--page" role="group" aria-label="Filter reels by type of business">
          {[{ id: 'all', name: 'Sab' }, ...store.categories].map((c) => <button key={c.id} type="button" className={`i-c-${c.id} ${category === c.id ? 'is-on' : ''}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.name}</button>)}
        </div>
        <div className="i-wall" aria-live="polite">{list.map((r) => <ReelTile key={r.sku} reel={r} />)}</div>
        <div className="i-reels__end">
          {limit && list.length >= limit ? <button type="button" className="k-btn k-btn--brand k-btn--lg" onClick={() => setMode('store', '#reels')}>Saari {all.length} reels</button> : null}
          <p className="k-note">{store.catalogueNote} Followers and posts from <a href={store.tenantMeta.profileUrl} target="_blank" rel="noopener noreferrer">{f.source}</a>, {f.items[1].value} posts so far.</p>
        </div>
      </div>
    </section>
  );
}

export function Bookings() {
  const { store, mode, offersVisible, offerPath, scrollMemo } = useKit();
  if (!offersVisible) return null;
  const list = store.activeOffers.filter((o) => mode === 'store' || o.stage === 'both');
  return (
    <section className="k-section i-book" id="offers" tabIndex={-1} aria-labelledby="book-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="book-title" className="k-h2">Kya book kar sakte ho</h2></header>
        <ul className="i-stories" data-count={list.length}>
          {list.map((o) => (
            <li key={o.id}>
              <img src={o.image} alt="" loading="lazy" width="720" height="1280" />
              <div className="i-stories__copy"><h3><Link to={offerPath(o.id)} onClick={() => scrollMemo.current.set('list', window.scrollY)}>{o.title}</Link></h3><p>{o.summary}</p><OfferActions offer={o} /></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Process() {
  const { store } = useKit();
  return (
    <section className="k-section" id="process" tabIndex={-1} aria-labelledby="process-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="process-title" className="k-h2">DM se reel tak</h2></header>
        <ol className="i-steps">{store.process.map((s, i) => <li key={s.title}><b aria-hidden="true">{i + 1}</b><h3>{s.title}</h3><p>{s.body}</p></li>)}</ol>
      </div>
    </section>
  );
}

export function Beyond() {
  const { store } = useKit();
  return (
    <section className="k-section" id="beyond" tabIndex={-1} aria-labelledby="beyond-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="beyond-title" className="k-h2">Promotions ke baad bhi camera on</h2></header>
        <ul className="i-more">
          {store.beyond.map((b) => (
            <li key={b.id}><a href={b.url} target="_blank" rel="noopener noreferrer"><strong>{b.title}</strong><span><b>{b.kicker}</b>{b.body}</span><i><Icon name={b.id === 'vlogs' ? 'youtube' : 'play'} size={28} /><span className="k-sr">{b.cta}</span></i></a></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ContactSection() {
  const { store, open } = useKit();
  const t = store.tenantMeta;
  return (
    <section className="i-end" id="contact" tabIndex={-1} aria-labelledby="contact-title">
      <div className="k-wrap i-end__in">
        <div>
          <h2 id="contact-title" className="i-giant">Chalo, reel banate hain.</h2>
          <p>Shop ka naam, area aur ek offer bhejo. Baaki DM par.</p>
          <div className="k-row">
            <Contact className="k-btn k-btn--main k-btn--lg" from="contact">DM @{t.handle}</Contact>
            <a className="k-btn i-btn-glass k-btn--lg" href={t.youtubeUrl} target="_blank" rel="noopener noreferrer"><Icon name="youtube" />YouTube</a>
            <button type="button" className="k-btn i-btn-glass k-btn--lg" onClick={() => open('share')}><Icon name="qr" />QR</button>
          </div>
        </div>
        <img src="/assets/influencer/t-smile.webp" alt="Ashish waving at the camera with a cold coffee during a cafe shoot" loading="lazy" width="720" height="1280" />
      </div>
    </section>
  );
}
