import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import MIcon from './icons.jsx';
import { useMed } from './MedContext.jsx';
import { StatusPill } from './chrome.jsx';
import { daysUntil, fmtTime, medWa, offerPath, offerWa, productWa, todayKey } from './lib.js';
import { track } from '../lib/api.js';

/* ------------------------------------------------------------ hero */

export function Hero() {
  const { store, mode, theme } = useMed();
  const h = store.hero;
  const c = store.campaign;
  const t = store.tenantMeta;
  const camp = mode === 'spotlight';
  const d = daysUntil(c.startsAt);
  const dEnd = daysUntil(c.endsAt);
  const campChip = d > 0 ? `Starts in ${d} day${d === 1 ? '' : 's'}` : dEnd >= 0 ? 'On now' : null;

  return (
    <section className={`m-hero ${camp ? 'm-hero--camp' : ''} ${theme === 'special' ? 'm-hero--special' : ''}`} id="top" aria-labelledby="m-hero-title">
      <div className="m-wrap m-hero__grid">
        <div className="m-hero__copy">
          <p className="m-hero__eyebrow">
            <span className="m-pill m-pill--soft">{camp ? c.kicker : h.kicker}</span>
            {camp && campChip ? <span className="m-pill m-pill--accent">{campChip}</span> : null}
          </p>
          <h1 id="m-hero-title" className="m-hero__title">{camp ? c.title : h.title}</h1>
          <p className="m-hero__sub">{camp ? c.sub : h.sub}</p>

          <div className="m-hero__cta">
            <a className="m-btn m-btn--wa m-btn--lg" href={medWa(store, 'prescription')} target="_blank" rel="noopener noreferrer" onClick={() => track('med_wa', { from: 'hero', kind: 'prescription' })}>
              <MIcon name="whatsapp" size={22} /> WhatsApp par parchi bhejein
            </a>
            <a className="m-btn m-btn--soft m-btn--lg" href={t.phoneHref} onClick={() => track('med_call', { from: 'hero' })}>
              <MIcon name="phone" size={20} /> Call store
            </a>
          </div>
          <p className="m-hero__mr" lang="mr">{h.marathi}</p>
          <p className="m-hero__privacy"><MIcon name="lock" size={15} /> Only our registered pharmacist sees your prescription.</p>
        </div>

        <div className="m-hero__side">
          <figure className="m-hero__media">
            <picture>
              <source media="(max-width: 767px)" srcSet={h.image.mobile} />
              <img src={h.image.wide} srcSet={`${h.image.tablet} 1024w, ${h.image.wide} 1600w`} sizes="(min-width: 900px) 50vw, 100vw" alt={h.image.alt} fetchpriority="high" decoding="async" />
            </picture>
            <span className="m-hero__float m-hero__float--a" aria-hidden="true"><img src="/assets/medical/p-bp-monitor.webp" alt="" /></span>
            <span className="m-hero__float m-hero__float--b" aria-hidden="true"><img src="/assets/medical/p-pillbox.webp" alt="" /></span>
            <span className="m-hero__badge" aria-hidden="true"><MIcon name="truck" size={18} /> Free delivery · 3 km</span>
          </figure>
          <div className="m-slip" aria-label="Store status">
            <div className="m-slip__head">
              <StatusPill />
              <a className="m-slip__map" href={t.address.mapsUrl} target="_blank" rel="noopener noreferrer"><MIcon name="map" size={16} /> Directions</a>
            </div>
            <dl className="m-slip__facts">
              <div><dt><MIcon name="clock" size={16} /></dt><dd>{store.hours.summary}</dd></div>
              <div><dt><MIcon name="pin" size={16} /></dt><dd>{t.address.landmark}, {t.address.city.split(',')[0]}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ quick actions */

export function QuickActions() {
  const { store } = useMed();
  return (
    <section className="m-quick" aria-label="Quick actions">
      <div className="m-wrap">
        <ul className="m-quick__grid" role="list">
          {store.quickActions.map((q) => {
            const href = q.action === 'call' ? store.tenantMeta.phoneHref : medWa(store, q.template);
            const ext = q.action !== 'call';
            return (
              <li key={q.id}>
                <a className={`m-qa ${q.primary ? 'is-primary' : ''}`} href={href} target={ext ? '_blank' : undefined} rel={ext ? 'noopener noreferrer' : undefined} onClick={() => track('med_quick', { id: q.id })}>
                  <span className="m-qa__icon"><MIcon name={q.icon} size={24} /></span>
                  <span className="m-qa__txt">
                    <strong>{q.label}</strong>
                    <small>{q.sub}</small>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ offers */

export function OfferCard({ offer, index }) {
  const { store, saved, toggleSaved, open, scrollMemo } = useMed();
  const location = useLocation();
  const liked = saved.has(offer.id);
  const remember = () => scrollMemo.current.set('list', { y: window.scrollY, path: `${location.pathname}${location.search}` });
  return (
    <article className={`m-offer ${index === 0 ? 'm-offer--lead' : ''}`} aria-labelledby={`of-${offer.id}`}>
      <Link to={offerPath(offer.id)} className="m-offer__media" onClick={remember} tabIndex={-1} aria-hidden="true">
        <img src={offer.image} alt="" loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
        <span className="m-badge" aria-hidden="true">
          <strong>{offer.badge}</strong>
          <small>{offer.badgeSub}</small>
        </span>
      </Link>
      <div className="m-offer__body">
        <h3 id={`of-${offer.id}`} className="m-offer__title">
          <span className="sr-only">{offer.badge} {offer.badgeSub}: </span>
          {offer.title}
        </h3>
        <p className="m-offer__sum">{offer.summary}</p>
        <div className="m-offer__actions">
          <a className="m-btn m-btn--wa m-btn--sm" href={offerWa(store, offer)} target="_blank" rel="noopener noreferrer" onClick={() => track('med_offer_wa', { id: offer.id })}>
            <MIcon name="whatsapp" size={18} /> {offer.primary.label}
          </a>
          <Link className="m-btn m-btn--ghost m-btn--sm" to={offerPath(offer.id)} onClick={remember} data-offer-trigger={offer.id}>
            {offer.secondary.label} <MIcon name="arrow" size={16} />
          </Link>
          <span className="m-offer__icons">
            <button type="button" className={`m-iconbtn m-iconbtn--sm ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? 'Remove from saved' : 'Save offer'} onClick={() => toggleSaved(offer.id)}>
              <MIcon name="heart" size={20} />
            </button>
            <button type="button" className="m-iconbtn m-iconbtn--sm" aria-label="Share offer" onClick={() => open('share', { offerId: offer.id, title: offer.title })}>
              <MIcon name="share" size={20} />
            </button>
          </span>
        </div>
      </div>
    </article>
  );
}

export function Offers() {
  const { store, mode, offersVisible } = useMed();
  if (!offersVisible) return null;
  const list = store.activeOffers.filter((o) => o.stage === 'both' || (mode === 'spotlight' ? o.stage === 'opening' : true));
  return (
    <section className="m-section" id="offers" tabIndex={-1} aria-labelledby="m-offers-title">
      <div className="m-wrap">
        <header className="m-head">
          <p className="m-kicker">{mode === 'spotlight' ? 'Opening week' : 'This month'}</p>
          <h2 id="m-offers-title" className="m-h2">Offers at the counter</h2>
        </header>
        <div className="m-offers">
          {list.map((o, i) => <OfferCard key={o.id} offer={o} index={i} />)}
        </div>
        <p className="m-disclaimer"><MIcon name="info" size={16} /> {store.offerDisclaimer}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ categories + catalogue */

export function Categories() {
  const { store, category, setCategory } = useMed();
  return (
    <section className="m-section" id="categories" tabIndex={-1} aria-labelledby="m-cat-title">
      <div className="m-wrap">
        <header className="m-head m-head--row">
          <div>
            <p className="m-kicker">Browse</p>
            <h2 id="m-cat-title" className="m-h2">Aaj kya chahiye?</h2>
          </div>
          <button type="button" className="m-textlink" onClick={() => { setCategory('all'); document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' }); }}>
            Sab dekhiye <MIcon name="arrow" size={16} />
          </button>
        </header>
        <ul className="m-domes" role="list">
          {store.categories.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={`m-dome m-tone-${c.tone} ${category === c.id ? 'is-on' : ''}`}
                aria-pressed={category === c.id}
                onClick={() => {
                  setCategory(category === c.id ? 'all' : c.id);
                  requestAnimationFrame(() => document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                }}
              >
                <span className="m-dome__art">{c.image ? <img src={c.image} alt="" loading="lazy" /> : <MIcon name={c.icon} size={34} />}</span>
                <span className="m-dome__name">{c.name}</span>
                <span className="m-dome__sub">{c.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Catalogue({ limit }) {
  const { store, category, setCategory, saved, toggleSaved, open } = useMed();
  const list = useMemo(() => {
    const l = category === 'all' ? store.catalogue : store.catalogue.filter((p) => p.category === category);
    return limit ? l.slice(0, limit) : l;
  }, [store.catalogue, category, limit]);
  return (
    <section className="m-section m-section--tint" id="catalogue" tabIndex={-1} aria-labelledby="m-catalogue-title">
      <div className="m-wrap">
        <header className="m-head">
          <p className="m-kicker">Featured at Aarogya</p>
          <h2 id="m-catalogue-title" className="m-h2">Popular at our counter</h2>
        </header>
        <div className="m-chips" role="group" aria-label="Filter by category">
          {[{ id: 'all', name: 'All' }, ...store.categories].map((c) => (
            <button key={c.id} type="button" className={`m-chip-btn ${category === c.id ? 'is-on' : ''}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
        <ul className="m-products" role="list" aria-live="polite">
          {list.map((p, i) => {
            const liked = saved.has(p.sku);
            return (
              <li key={p.sku} className="m-product" style={{ '--i': i }}>
                <button type="button" className={`m-product__media ${p.image ? '' : 'is-icon'}`} onClick={() => open('quick', { sku: p.sku })} aria-label={`View ${p.name}`}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" decoding="async" /> : <MIcon name={p.icon} size={44} stroke={1.5} />}
                  {p.tag ? <span className="m-tag">{p.tag}</span> : null}
                </button>
                <button type="button" className={`m-heart ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? `Remove ${p.name} from saved` : `Save ${p.name}`} onClick={() => toggleSaved(p.sku)}>
                  <MIcon name="heart" size={20} />
                </button>
                <div className="m-product__body">
                  <h3 className="m-product__name">{p.name}</h3>
                  <p className="m-product__spec">{p.spec}</p>
                  <a className="m-btn m-btn--wa-soft m-btn--sm m-btn--block" href={productWa(store, p)} target="_blank" rel="noopener noreferrer" onClick={() => track('med_product_wa', { sku: p.sku })}>
                    <MIcon name="whatsapp" size={18} /> Enquire
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="m-disclaimer"><MIcon name="info" size={16} /> Prescription medicines are not listed online. Send your parchi and our pharmacist will confirm availability.</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ editorial band */

export function Editorial() {
  const { store } = useMed();
  const e = store.editorial;
  if (!e) return null;
  return (
    <section className="m-section m-section--tight" aria-labelledby="m-ed-title">
      <div className="m-wrap">
        <div className="m-editorial">
          <img src={e.image} alt={e.alt} loading="lazy" decoding="async" />
          <div className="m-editorial__copy">
            <p className="m-pill m-pill--glass">{e.kicker}</p>
            <h2 id="m-ed-title" className="m-editorial__line">{e.line}</h2>
            <p className="m-editorial__sub">{e.sub}</p>
            <Link className="m-btn m-btn--light" to={offerPath(e.offerId)}>{e.cta} <MIcon name="arrow" size={18} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ short visuals (reels) */

export function Reels() {
  const { store } = useMed();
  if (!store.reels?.length) return null;
  return (
    <section className="m-section m-section--tight" aria-labelledby="m-reels-title">
      <div className="m-wrap">
        <header className="m-head m-head--row">
          <div>
            <p className="m-kicker">Short visuals</p>
            <h2 id="m-reels-title" className="m-h2 m-h2--sm">Aarogya mein aaj</h2>
          </div>
        </header>
      </div>
      <ul className="m-reels" role="list">
        {store.reels.map((r) => (
          <li key={r.id} className="m-reel">
            <img src={r.image} alt="" loading="lazy" decoding="async" style={{ objectPosition: r.pos }} />
            <span className="m-reel__tag">{r.tag}</span>
            <p className="m-reel__title">{r.title}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------ care tips strip */

export function CareTips() {
  const { store } = useMed();
  return (
    <section className="m-section m-section--tight" aria-labelledby="m-tips-title">
      <div className="m-wrap">
        <header className="m-head m-head--row">
          <div>
            <p className="m-kicker">Care tips</p>
            <h2 id="m-tips-title" className="m-h2 m-h2--sm">Small habits, safer medicines</h2>
          </div>
        </header>
      </div>
      <ul className="m-tips" role="list">
        {store.careTips.map((t) => (
          <li key={t.id} className={`m-tip m-tone-${t.tone}`}>
            <span className="m-tip__icon"><MIcon name={t.icon} size={24} /></span>
            <h3>{t.title}</h3>
            <p>{t.body}</p>
            <a href={medWa(store, 'general')} target="_blank" rel="noopener noreferrer">Ask our pharmacist <MIcon name="arrow" size={15} /></a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------ trust */

export function Trust() {
  const { store } = useMed();
  const l = store.license;
  return (
    <section className="m-section m-section--tint" id="trust" tabIndex={-1} aria-labelledby="m-trust-title">
      <div className="m-wrap m-trust">
        <div>
          <header className="m-head">
            <p className="m-kicker">Bharosa</p>
            <h2 id="m-trust-title" className="m-h2">Licensed, checked, and on your bill.</h2>
          </header>
          <ul className="m-pillars" role="list">
            {store.trustPillars.map((p) => (
              <li key={p.id}>
                <span className="m-pillars__icon"><MIcon name={p.icon} /></span>
                <div><h3>{p.title}</h3><p>{p.body}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="m-cert" aria-label="Statutory store details">
          <p className="m-cert__head"><MIcon name="shield" size={18} /> Statutory details</p>
          <dl className="m-ledger">
            <div><dt>Retail drug licence</dt><dd>{l.retail}</dd></div>
            <div><dt>Licence type</dt><dd>{l.forms}</dd></div>
            <div><dt>Pharmacist</dt><dd>{l.pharmacistReg}</dd></div>
            <div><dt>GSTIN</dt><dd>{l.gstin}</dd></div>
          </dl>
          <p className="m-cert__note">{l.note}</p>
          <ul className="m-services" role="list">
            {store.services.map((s) => (
              <li key={s.id}><MIcon name={s.icon} /><div><strong>{s.title}</strong><span>{s.body}</span></div></li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ story + reviews */

export function Story() {
  const { store } = useMed();
  const s = store.story;
  const r = store.reviews;
  return (
    <section className="m-section" id="story" aria-labelledby="m-story-title">
      <div className="m-wrap m-story">
        <div>
          <p className="m-kicker">{s.kicker}</p>
          <h2 id="m-story-title" className="m-h2">{s.title}</h2>
          {s.body.map((p) => <p key={p.slice(0, 12)} className="m-lead">{p}</p>)}
        </div>
        <div className="m-reviews">
          <div className="m-reviews__head">
            <p><strong>{r.rating}</strong> on Google</p>
            <a href={r.link} target="_blank" rel="noopener noreferrer">Read reviews <MIcon name="arrow" size={15} /></a>
          </div>
          <ul role="list">
            {r.items.map((it) => (
              <li key={it.id} className="m-review">
                {it.placeholder ? <span className="m-chip">Sample</span> : null}
                <p>{it.text}</p>
                <p className="m-review__by">{it.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ visit */

export function Visit() {
  const { store } = useMed();
  const t = store.tenantMeta;
  const today = todayKey();
  return (
    <section className="m-section" id="visit" tabIndex={-1} aria-labelledby="m-visit-title">
      <div className="m-wrap m-visit">
        <figure className="m-visit__media">
          <img src={store.visit.image} alt={store.visit.imageAlt} loading="lazy" decoding="async" />
        </figure>
        <div>
          <p className="m-kicker">Visit &amp; connect</p>
          <h2 id="m-visit-title" className="m-h2">{t.address.landmark}.</h2>
          <p className="m-lead">{t.address.line}, {t.address.city} {t.address.pin}</p>
          <div className="m-row">
            <a className="m-btn m-btn--brand" href={t.address.mapsUrl} target="_blank" rel="noopener noreferrer"><MIcon name="map" size={18} /> Directions</a>
            <a className="m-btn m-btn--outline" href={t.phoneHref}><MIcon name="phone" size={18} /> {t.phone}</a>
            <a className="m-btn m-btn--wa" href={medWa(store, 'general')} target="_blank" rel="noopener noreferrer"><MIcon name="whatsapp" size={18} /> WhatsApp</a>
          </div>
          <table className="m-hours">
            <caption>Timings <StatusPill compact /></caption>
            <tbody>
              {store.hours.week.map((d) => (
                <tr key={d.day} className={d.day === today ? 'is-today' : ''}>
                  <th scope="row">{d.day}{d.day === today ? <span className="sr-only"> (today)</span> : null}</th>
                  <td>{fmtTime(d.open)} – {fmtTime(d.close)}{d.open2 ? `, ${fmtTime(d.open2)} – ${fmtTime(d.close2)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="m-emergency"><MIcon name="info" size={18} /> {t.emergencyNote}</p>
          <ul className="m-socials" role="list">
            {t.socials.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ switch-to-full-store band (spotlight) */

export function FullStoreBand() {
  const { setMode } = useMed();
  return (
    <section className="m-section m-section--tight" aria-label="See the full store">
      <div className="m-wrap">
        <button type="button" className="m-band" onClick={() => setMode('store')}>
          <span>
            <strong>See the full store</strong>
            <small>Categories, devices, care tips, timings and licence details</small>
          </span>
          <MIcon name="arrow" />
        </button>
      </div>
    </section>
  );
}
