import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact, Hours, OfferActions, StatusPill } from '../shared/kit/ui.jsx';
import { AddButton, cutout, useBasket } from './basket.jsx';
import Pile from './Pile.jsx';

export function Hero() {
  const { store, open, goToSection } = useKit();
  const h = store.hero;
  const a = store.announcement;
  return (
    <section className="g-hero" id="top" tabIndex={-1} aria-labelledby="g-title">
      <div className="g-hero__copy">
        <button type="button" className="g-ping" onClick={() => goToSection(a.target)}><i aria-hidden="true" />{a.text}</button>
        <h1 id="g-title">{h.title.map((t) => <span key={t}>{t}</span>)}</h1>
        <p>{h.line}</p>
        <button type="button" className="g-find g-find--hero" onClick={() => open('search')}><Icon name="search" size={24} /><span>Chawal, dal, doodh</span><b>Dhoondho</b></button>
      </div>
      <Pile />
    </section>
  );
}

/** Six aisles, each its own colour; the same colour follows the product everywhere. */
export function Aisles() {
  const { store, setCategory, mode, setMode } = useKit();
  const pick = (id) => {
    setCategory(id);
    if (mode === 'store') requestAnimationFrame(() => document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' }));
    else setMode('store', '#catalogue');
  };
  return (
    <section className="k-section" id="categories" tabIndex={-1} aria-labelledby="aisle-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="aisle-title" className="k-h2">Kis khaane mein?</h2></header>
        <ul className="g-aisles">
          {store.categories.map((c) => {
            const items = store.catalogue.filter((p) => p.category === c.id);
            return (
              <li key={c.id} style={{ '--tile': `var(--c-${c.id})` }}>
                <button type="button" onClick={() => pick(c.id)}>
                  <strong>{c.name}</strong><small>{c.sub}</small>
                  <span className="g-aisles__pics" data-n={Math.min(3, items.length)} aria-hidden="true">{items.slice(0, 3).map((p) => <img key={p.sku} src={cutout(p)} alt="" width="200" height="200" loading="lazy" />)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Catalogue() {
  const { store, category, setCategory, saved, toggleSaved, open } = useKit();
  const list = useMemo(() => (category === 'all' ? store.catalogue : store.catalogue.filter((p) => p.category === category)), [store, category]);
  return (
    <section className="k-section" id="catalogue" tabIndex={-1} aria-labelledby="cat-title">
      <div className="k-wrap">
        <header className="g-cat__head"><h2 id="cat-title" className="k-h2">Poori dukan</h2><button type="button" className="k-iconbtn" onClick={() => open('search')} aria-label="Search the shop"><Icon name="search" /></button></header>
        <div className="g-rail" role="group" aria-label="Filter by aisle">
          {[{ id: 'all', name: 'Sab', image: '/assets/grocery/tomato.webp' }, ...store.categories].map((c) => (
            <button key={c.id} type="button" className={category === c.id ? 'is-on' : ''} style={{ '--tile': `var(--c-${c.id})` }} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}><img src={cutout(c)} alt="" width="56" height="56" />{c.name}</button>
          ))}
        </div>
        <ul className="g-goods" aria-live="polite">
          {list.map((p) => {
            const liked = saved.has(p.sku);
            return (
              <li key={p.sku} data-item="" className={p.tag ? 'has-tag' : ''} style={{ '--tile': `var(--c-${p.category})` }}>
                <div className="g-goods__pic"><img src={cutout(p)} alt="" width="440" height="440" loading="lazy" decoding="async" />{p.tag ? <span className="g-tag">{p.tag}</span> : null}</div>
                <button type="button" className={`k-iconbtn k-iconbtn--bare g-heart ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? `Remove ${p.name} from saved` : `Save ${p.name}`} onClick={() => toggleSaved(p.sku)}><Icon name="heart" size={22} /></button>
                <h3>{p.name}<small lang="mr">{p.mr}</small></h3><p>{p.spec}</p>
                <AddButton product={p} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function ReadyLists() {
  const { store, open } = useKit();
  const { load, bySku } = useBasket();
  return (
    <section className="k-section" id="ready" tabIndex={-1} aria-labelledby="ready-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="ready-title" className="k-h2">Bani-banayi list</h2><p className="k-lead">Ek tap mein basket bhar jaati hai. Phir jo badalna ho, badlo.</p></header>
        <ul className="g-ready">
          {store.readyLists.map((l) => {
            const skus = Object.keys(l.items);
            const n = skus.length + (l.extra?.length ?? 0);
            return (
              <li key={l.id}>
                <div className="g-ready__pics" aria-hidden="true">{skus.slice(0, 5).map((s, i) => <img key={s} style={{ '--i': i }} src={cutout(bySku[s])} alt="" width="200" height="200" loading="lazy" />)}</div>
                <h3>{l.name}</h3>
                <p>{skus.slice(0, 3).map((s) => `${bySku[s].name} ${l.items[s]}`).join(', ')}{n > 3 ? ` aur ${n - 3}` : ''}</p>
                <button type="button" className="k-btn k-btn--brand" onClick={() => { load(l); open('basket'); }}><Icon name="bag" size={20} />Basket mein daalo</button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Offers() {
  const { store, mode, offersVisible, offerPath, scrollMemo } = useKit();
  if (!offersVisible) return null;
  const list = store.activeOffers.filter((o) => mode === 'store' || o.stage === 'both');
  return (
    <section className="k-section" id="offers" tabIndex={-1} aria-labelledby="offers-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="offers-title" className="k-h2">Is hafte counter par</h2></header>
        <ul className="g-offers">
          {list.map((o) => (
            <li key={o.id}>
              <div className="g-offers__pic"><img src={o.image} srcSet={`${o.imageSmall} 768w, ${o.image} 1536w`} sizes="(min-width: 900px) 620px, 100vw" alt="" loading="lazy" /><span className="g-tag">{o.kicker}</span></div>
              <div className="g-offers__copy"><h3><Link to={offerPath(o.id)} onClick={() => scrollMemo.current.set('list', window.scrollY)}>{o.title}</Link></h3><p>{o.summary}</p><OfferActions offer={o} /></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const lastMonth = (ms, m) => { let x = m; while (ms.includes((x % 12) + 1)) x = (x % 12) + 1; return MONTHS[x - 1]; };
export function Season() {
  const { store } = useKit();
  const now = Number(new Intl.DateTimeFormat('en-GB', { month: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()));
  const [m, setM] = useState(now);
  const on = store.season.rows.filter((r) => r.months.includes(m));
  return (
    <section className="k-section" id="season" tabIndex={-1} aria-labelledby="season-title">
      <div className="k-wrap">
        <div className="g-season">
          <h2 id="season-title" className="k-h2">{store.season.title}</h2>
          <div className="g-months" role="group" aria-label="Choose a month">
            {MONTHS.map((x, i) => <button key={x} type="button" className={`${m === i + 1 ? 'is-on' : ''} ${now === i + 1 ? 'is-now' : ''}`} aria-pressed={m === i + 1} onClick={() => setM(i + 1)}>{x}</button>)}
          </div>
          <ul key={m} aria-live="polite">
            {on.length ? on.map((r, i) => <li key={r.name} style={{ '--i': i }}><strong>{r.name}</strong><span lang="mr">{r.mr}</span><small>{lastMonth(r.months, m)} tak</small></li>) : <li><strong>Barsaat ka mahina</strong><small>Local bhaji roz subah badalti hai. WhatsApp par poocho.</small></li>}
          </ul>
          <p className="k-note">{store.season.note}</p>
        </div>
      </div>
    </section>
  );
}

export function Trust() {
  const { store } = useKit();
  return (
    <section className="k-section" id="trust" tabIndex={-1} aria-labelledby="trust-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="trust-title" className="k-h2">Vajan pakka, hisaab saaf</h2></header>
        <ul className="g-trust">{store.trustPillars.map((t) => <li key={t.title}><Icon name={t.icon} size={34} stroke={1.9} /><h3>{t.title}</h3><p>{t.body}</p></li>)}</ul>
      </div>
    </section>
  );
}

export function Visit() {
  const { store } = useKit();
  const t = store.tenantMeta;
  const s = store.story;
  return (
    <section className="k-section" id="visit" tabIndex={-1} aria-labelledby="visit-title">
      <div className="k-wrap">
        <div className="g-visit">
          <img src={s.image} srcSet={`${s.imageSmall} 768w, ${s.image} 1536w`} sizes="100vw" alt={s.imageAlt} loading="lazy" />
          <div className="g-visit__card">
            <h2 id="visit-title" className="k-h2">{s.title}</h2>
            <p>{s.body}</p>
            <div className="g-visit__when"><StatusPill /><Hours /></div>
            <p>{t.address.line}</p>
            <div className="k-row">
              <a className="k-btn k-btn--brand" href={t.address.mapsUrl} target="_blank" rel="noopener noreferrer"><Icon name="map" size={20} />Raasta</a>
              <a className="k-btn g-btn-soft" href={t.phoneHref}><Icon name="phone" size={20} />Call</a>
              <Contact className="k-btn g-btn-soft" from="visit">WhatsApp</Contact>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
