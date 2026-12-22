import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';
import { Contact, Hours, OfferActions, StatusPill } from '../shared/kit/ui.jsx';

/** Subsidy as three steps of a staircase, because it grows with size and then stops. */
export function Subsidy() {
  const { store } = useKit();
  const s = store.subsidy;
  const open = s.status === 'open';
  return (
    <section className="k-section" id="subsidy" tabIndex={-1} aria-labelledby="sub-title">
      <div className="k-wrap">
        <div className="s-sub">
          <div className="s-sub__text">
            <p className={`s-lamp ${open ? 'is-open' : ''}`}><i aria-hidden="true" />{open ? 'Khula hai' : 'Abhi ruka hua hai'}</p>
            <h2 id="sub-title" className="k-h2">{open ? s.openCopy.title : s.title}</h2>
            <p className="k-lead">{open ? s.openCopy.body : s.body}</p>
            <div className="k-row">
              {open ? null : <Contact className="k-btn s-btn-gold" from="subsidy" template="subsidy">Khulne par batao</Contact>}
              <a className="k-btn s-btn-soft" href={s.portalUrl} target="_blank" rel="noopener noreferrer">Official portal</a>
            </div>
            <p className="k-note">Checked {s.asOf}. Source: <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer">{s.sourceLabel}</a></p>
          </div>
          <div className="s-sub__side">
            <ol className="s-stairs" data-off={!open} aria-label={s.amountsNote}>
              {s.amounts.map((a, i) => <li key={a.kw} style={{ '--i': i }}><strong>{a.value}</strong><span>{a.kw}</span></li>)}
            </ol>
            <p className="k-note">{s.amountsNote}</p>
          </div>
        </div>
        <ul className="s-sub__steps">{s.steps.map((x, i) => <li key={x}><Icon name={['check', 'calendar', 'shield'][i] ?? 'info'} size={22} />{x}</li>)}</ul>
      </div>
    </section>
  );
}

export function Services() {
  const { store, mode, offersVisible, offerPath, scrollMemo } = useKit();
  if (!offersVisible) return null;
  const list = store.activeOffers.filter((o) => mode === 'store' || o.stage === 'both');
  return (
    <section className="k-section" id="offers" tabIndex={-1} aria-labelledby="serv-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="serv-title" className="k-h2">Hum kya karte hain</h2></header>
        <ul className={`s-services s-services--${list.length}`}>
          {list.map((o) => (
            <li key={o.id} className="s-serv">
              <img src={o.image} srcSet={`${o.imageSmall} 768w, ${o.image} 1536w`} sizes="(min-width: 900px) 720px, 88vw" alt="" loading="lazy" />
              <div className="s-serv__card">
                <h3><Link to={offerPath(o.id)} onClick={() => scrollMemo.current.set('list', window.scrollY)}>{o.title}</Link></h3>
                <p>{o.summary}</p>
                <OfferActions offer={o} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Six parts of a system. Pick one, or swipe the strip; the stage follows. */
export function Parts() {
  const { store, saved, toggleSaved } = useKit();
  const cat = Object.fromEntries(store.categories.map((c) => [c.id, c.name]));
  const [at, setAt] = useState(0);
  const p = store.catalogue[at];
  const liked = saved.has(p.sku);
  return (
    <section className="k-section" id="catalogue" tabIndex={-1} aria-labelledby="parts-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="parts-title" className="k-h2">Chhat se meter tak, kya lagta hai</h2></header>
        <div className="s-parts">
          <div className="s-parts__stage" id="part-stage" role="tabpanel" aria-label={p.name}>
            <div className="s-parts__img" key={p.sku}><img src={p.image} alt="" width="520" height="520" /></div>
            <div className="s-parts__copy" aria-live="polite">
              <p className="k-kicker">{cat[p.category]}</p><h3>{p.name}</h3><p>{p.job}</p><p className="s-parts__spec">{p.spec}</p>
              <button type="button" className={`k-btn s-btn-soft ${liked ? 'is-liked' : ''}`} aria-pressed={liked} onClick={() => toggleSaved(p.sku)}><Icon name="heart" size={20} />{liked ? 'Saved' : 'Save karo'}</button>
            </div>
          </div>
          <div className="s-parts__rail" role="tablist" aria-label="Parts">
            {store.catalogue.map((x, i) => (
              <button key={x.sku} type="button" role="tab" id={`tab-${x.sku}`} aria-selected={i === at} aria-controls="part-stage" tabIndex={i === at ? 0 : -1} className={i === at ? 'is-on' : ''} onClick={() => setAt(i)}
                onKeyDown={(e) => {
                  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                  if (!d) return;
                  e.preventDefault();
                  const n = (i + d + store.catalogue.length) % store.catalogue.length;
                  setAt(n);
                  document.getElementById(`tab-${store.catalogue[n].sku}`)?.focus();
                }}><img src={x.image} alt="" width="96" height="96" loading="lazy" /><span>{x.name}</span></button>
            ))}
          </div>
        </div>
        <p className="s-hint"><Icon name="info" size={20} />{store.catalogueNote}</p>
      </div>
    </section>
  );
}

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function Year() {
  const { store } = useKit();
  const y = store.months;
  const [at, setAt] = useState(new Date().getMonth());
  return (
    <section className="k-section" id="year" tabIndex={-1} aria-labelledby="year-title">
      <div className="k-wrap">
        <div className="s-year">
          <header><h2 id="year-title" className="k-h2">{y.title}</h2><p className="k-lead">{y.dip}</p>
            <p className="s-year__read" aria-live="polite"><strong>{y.values[at]}%</strong><span>{M[at]}, best month ke muqable</span></p></header>
          <ol className="s-year__bars">
            {y.values.map((v, i) => <li key={M[i]}><button type="button" className={`${i > 4 && i < 9 ? 'is-rain' : ''} ${i === at ? 'is-on' : ''}`} aria-pressed={i === at} aria-label={`${M[i]}, ${v} percent`} style={{ '--v': `${v}%` }} onClick={() => setAt(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setAt(i)}><i aria-hidden="true" /><span aria-hidden="true">{M[i]}</span></button></li>)}
          </ol>
          <p className="k-note">{y.note}</p>
        </div>
      </div>
    </section>
  );
}

export function Process() {
  const { store } = useKit();
  const icons = ['map', 'list', 'check', 'tool', 'meter', 'sun'];
  return (
    <section className="k-section" id="process" tabIndex={-1} aria-labelledby="proc-title">
      <div className="k-wrap">
        <header className="k-head"><h2 id="proc-title" className="k-h2">Survey se switch-on tak</h2></header>
        <ol className="s-path">{store.process.map((s, i) => <li key={s.title}><span className="s-path__dot"><Icon name={icons[i] ?? 'check'} size={24} /></span><div><h3>{s.title}</h3><p>{s.body}</p></div></li>)}</ol>
      </div>
    </section>
  );
}

export function Faqs() {
  const { store } = useKit();
  return (
    <section className="k-section" id="faqs" tabIndex={-1} aria-labelledby="faq-title">
      <div className="k-wrap s-faq">
        <h2 id="faq-title" className="k-h2">Sab yahi poochte hain</h2>
        <div>{store.faqs.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}<Icon name="plus" size={22} /></summary><p>{f.a}</p></details>)}</div>
      </div>
    </section>
  );
}

/** The day ends here: same house, after dark, still lit. */
export function Visit() {
  const { store } = useKit();
  const t = store.tenantMeta;
  return (
    <section className="s-visit" id="visit" tabIndex={-1} aria-labelledby="visit-title">
      <div className="k-wrap s-visit__in">
        <div className="s-visit__copy">
          <h2 id="visit-title">Aaj raat ka bill aakhri bada bill ho.</h2>
          <p>{t.address.line}. Demo panel, inverter and meter are on the wall.</p>
          <div className="k-row">
            <Contact className="k-btn s-btn-gold k-btn--lg" from="visit" template="survey">Survey book karo</Contact>
            <a className="k-btn s-btn-glass k-btn--lg" href={t.phoneHref}><Icon name="phone" size={20} />Call</a>
            <a className="k-btn s-btn-glass k-btn--lg" href={t.address.mapsUrl} target="_blank" rel="noopener noreferrer"><Icon name="map" size={20} />Raasta</a>
          </div>
          <div className="s-visit__hours"><StatusPill /><Hours /></div>
        </div>
        <img src={store.hero.image.night} srcSet="/assets/solar/house-night-768.webp 768w, /assets/solar/house-night.webp 1024w" sizes="(min-width: 900px) 620px, 100vw" alt="The same home at night with every window lit" width="1024" height="890" loading="lazy" />
      </div>
    </section>
  );
}
