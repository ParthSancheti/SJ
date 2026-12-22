import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import QRCode from 'qrcode';
import MIcon, { Mark } from './icons.jsx';
import { useMed } from './MedContext.jsx';
import { medWa, openStatus, productWa, shareUrlFor } from './lib.js';
import { track } from '../lib/api.js';
import { waLink } from '../lib/whatsapp.js';
import { VERTICALS } from '../shared/verticals.js';
import { prefetchVertical, useSwitchVertical } from '../shared/useSwitchVertical.js';

/* ------------------------------------------------------------ dialog shell */

export function Dialog({ open, onClose, title, children, variant = 'sheet', labelledBy }) {
  const ref = useRef(null);
  const prevFocus = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    prevFocus.current = document.activeElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex="0"]');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => ref.current?.querySelector('[data-autofocus], button')?.focus());
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      prevFocus.current?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={`m-dlg m-dlg--${variant}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="m-dlg__panel" role="dialog" aria-modal="true" aria-labelledby={labelledBy ?? 'm-dlg-title'} ref={ref}>
        {title ? (
          <div className="m-dlg__head">
            <h2 id="m-dlg-title" className="m-dlg__title">{title}</h2>
            <button type="button" className="m-iconbtn" onClick={onClose} aria-label="Close" data-autofocus>
              <MIcon name="close" />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ status pill */

export function StatusPill({ compact = false }) {
  const { store } = useMed();
  const [st, setSt] = useState(() => openStatus(store.hours));
  useEffect(() => {
    const id = setInterval(() => setSt(openStatus(store.hours)), 60000);
    return () => clearInterval(id);
  }, [store.hours]);
  return (
    <span className={`m-status ${st.open ? 'is-open' : 'is-closed'} ${st.closingSoon ? 'is-soon' : ''} ${compact ? 'm-status--compact' : ''}`}>
      <i aria-hidden="true" />
      {st.label}
    </span>
  );
}

/* ------------------------------------------------------------ header */

export function Header() {
  const { store, saved, open, mode, setMode, goToSection } = useMed();
  const t = store.tenantMeta;
  return (
    <header className="m-header">
      <div className="m-wrap m-header__row">
        <button type="button" className="m-brand" onClick={() => setMode(mode)} aria-label={`${t.brandName}, top of page`}>
          <Mark size={38} />
          <span className="m-brand__text">
            <span className="m-brand__name">{t.shortName}</span>
            <span className="m-brand__sub">Medical &amp; Wellness, Sinnar</span>
          </span>
        </button>
        <nav className="m-header__nav" aria-label="Sections">
          {[['offers', 'Offers'], ['categories', 'Kya chahiye'], ['trust', 'Bharosa'], ['visit', 'Milo']].map(([id, label]) => <button key={id} type="button" onClick={() => goToSection(id)}>{label}</button>)}
        </nav>
        <div className="m-header__status"><StatusPill compact /></div>
        <div className="m-header__actions">
          <button type="button" className="m-iconbtn m-iconbtn--count" onClick={() => open('saved')} aria-label={`Saved items: ${saved.size}`}>
            <MIcon name="heart" />
            {saved.size ? <span className="m-count">{saved.size}</span> : null}
          </button>
          <a className="m-btn m-btn--wa m-btn--sm m-hide-sm" href={medWa(store, 'general')} target="_blank" rel="noopener noreferrer" onClick={() => track('med_wa', { from: 'header' })}>
            <MIcon name="whatsapp" size={18} /> WhatsApp
          </a>
          <button type="button" className="m-iconbtn" onClick={() => open('menu')} aria-label="Website settings: business, view and theme">
            <MIcon name="dots" stroke={3} />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ three-dots menu */

export function MenuSheet() {
  const { store, overlay, close, theme, setTheme, mode, setMode, sound, setSound, open, offersVisible, setOffersVisible } = useMed();
  const switchTo = useSwitchVertical();
  const isOpen = overlay.name === 'menu';
  return (
    <Dialog open={isOpen} onClose={close} title="Settings" variant="side">
      <div className="m-menu">
        <section className="m-menu__group" aria-labelledby="mm-biz">
          <h3 id="mm-biz" className="m-menu__h">Business</h3>
          <div className="m-seg m-seg--biz" role="group" aria-label="Choose business">
            {VERTICALS.map((v) => (
              <button key={v.id} type="button" className={`m-seg__btn ${v.id === 'medical' ? 'is-on' : ''}`} aria-pressed={v.id === 'medical'} onPointerEnter={() => prefetchVertical(v.id)} onClick={() => { close(); if (v.id !== 'medical') switchTo(v.id); }}>
                <img src={v.thumb} alt="" width="72" height="62" loading="lazy" />
                {v.name}
              </button>
            ))}
            <button type="button" className="m-seg__btn" onClick={() => { close(); switchTo(null); }}>
              <span className="m-seg__home"><MIcon name="store" size={28} /></span>
              Home
            </button>
          </div>
        </section>

        <section className="m-menu__group" aria-labelledby="mm-view">
          <h3 id="mm-view" className="m-menu__h">View</h3>
          <div className="m-seg" role="group" aria-label="Page view">
            {[['spotlight', store.modeConfig.labels.spotlight], ['store', store.modeConfig.labels.store]].map(([id, label]) => (
              <button key={id} type="button" className={`m-seg__btn ${mode === id ? 'is-on' : ''}`} aria-pressed={mode === id} onClick={() => { close(); setMode(id); }}>
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="m-menu__group" aria-labelledby="mm-theme">
          <h3 id="mm-theme" className="m-menu__h">Theme</h3>
          <div className="m-themes" role="radiogroup" aria-labelledby="mm-theme">
            {store.themes.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={`m-theme ${theme === t.id ? 'is-on' : ''}`} onClick={() => setTheme(t.id)}>
                <span className="m-theme__sw" style={{ '--a': t.swatch[0], '--b': t.swatch[1] }} aria-hidden="true" />
                <span className="m-theme__txt">
                  <strong>{t.name}</strong>
                  <small>{t.note}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="m-menu__group" aria-labelledby="mm-more">
          <h3 id="mm-more" className="m-menu__h">More</h3>
          <div className="m-menu__list">
            <button type="button" className="m-menu__item" onClick={() => setOffersVisible(!offersVisible)} aria-pressed={offersVisible}>
              <MIcon name="gift" /> Offers: {offersVisible ? 'On' : 'Off'}
            </button>
            <button type="button" className="m-menu__item" onClick={() => setSound(!sound)} aria-pressed={sound}>
              <MIcon name={sound ? 'sound' : 'mute'} /> Benefit sounds: {sound ? 'On' : 'Off'}
            </button>
            <button type="button" className="m-menu__item" onClick={() => open('share')}>
              <MIcon name="qr" /> Share store / QR code
            </button>
          </div>
        </section>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------ sticky action bar (mobile) */

export function StickyBar() {
  const { store, overlay } = useMed();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 420);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const hidden = !show || Boolean(overlay.name);
  return (
    <div className={`m-sticky ${hidden ? 'is-hidden' : ''}`} aria-hidden={hidden}>
      <a className="m-btn m-btn--wa" tabIndex={hidden ? -1 : 0} href={medWa(store, 'prescription')} target="_blank" rel="noopener noreferrer" onClick={() => track('med_wa', { from: 'sticky', kind: 'prescription' })}>
        <MIcon name="whatsapp" size={20} /> Parchi bhejein
      </a>
      <a className="m-btn m-btn--outline" tabIndex={hidden ? -1 : 0} href={store.tenantMeta.phoneHref} onClick={() => track('med_call', { from: 'sticky' })}>
        <MIcon name="phone" size={20} /> Call
      </a>
    </div>
  );
}

/* ------------------------------------------------------------ saved drawer */

export function SavedDrawer() {
  const { store, overlay, close, saved, toggleSaved } = useMed();
  const isOpen = overlay.name === 'saved';
  const items = [
    ...store.catalogue.filter((p) => saved.has(p.sku)).map((p) => ({ id: p.sku, title: p.name, sub: p.spec, href: productWa(store, p) })),
    ...store.activeOffers.filter((o) => saved.has(o.id)).map((o) => ({ id: o.id, title: o.title, sub: o.summary, href: medWa(store, 'offer', { offerTitle: o.title }) })),
  ];
  const listText = items.map((i, n) => `${n + 1}. ${i.title}`).join('\n');
  return (
    <Dialog open={isOpen} onClose={close} title={`Saved (${items.length})`} variant="side">
      {items.length ? (
        <>
          <ul className="m-saved" role="list">
            {items.map((i) => (
              <li key={i.id} className="m-saved__item">
                <div>
                  <p className="m-saved__t">{i.title}</p>
                  <p className="m-saved__s">{i.sub}</p>
                </div>
                <div className="m-saved__a">
                  <a className="m-iconbtn" href={i.href} target="_blank" rel="noopener noreferrer" aria-label={`Ask about ${i.title} on WhatsApp`}><MIcon name="whatsapp" /></a>
                  <button type="button" className="m-iconbtn" onClick={() => toggleSaved(i.id)} aria-label={`Remove ${i.title}`}><MIcon name="close" /></button>
                </div>
              </li>
            ))}
          </ul>
          <a className="m-btn m-btn--wa m-btn--block" href={waLink(store.tenantMeta.whatsappNumber, `Namaste ${store.tenantMeta.brandName}, mujhe in items ke baare mein jaankari chahiye:\n${listText}`)} target="_blank" rel="noopener noreferrer">
            <MIcon name="whatsapp" size={20} /> Send list on WhatsApp
          </a>
        </>
      ) : (
        <p className="m-empty">Tap the heart on any item or offer to save it here. Then send the whole list to us on WhatsApp in one go.</p>
      )}
    </Dialog>
  );
}

/* ------------------------------------------------------------ QR share */

export function ShareModal() {
  const { store, overlay, close } = useMed();
  const isOpen = overlay.name === 'share';
  const url = shareUrlFor(store, overlay.data?.offerId);
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then(setSvg)
      .catch(() => setSvg(''));
  }, [isOpen, url]);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <Dialog open={isOpen} onClose={close} title={overlay.data?.title ? 'Share this offer' : 'Share our store'} variant="center">
      <div className="m-share">
        <div className="m-share__qr" aria-label={`QR code for ${url}`} role="img" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="m-share__url">{url.replace(/^https?:\/\//, '')}</p>
        <div className="m-row">
          <button type="button" className="m-btn m-btn--outline" onClick={async () => {
            try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}>
            <MIcon name="copy" size={18} /> {copied ? 'Copied' : 'Copy link'}
          </button>
          {canShare ? (
            <button type="button" className="m-btn m-btn--brand" onClick={() => navigator.share({ title: store.tenantMeta.brandName, url }).catch(() => {})}>
              <MIcon name="share" size={18} /> Share
            </button>
          ) : null}
        </div>
        <p className="m-share__credit">{store.tenantMeta.poweredBy}</p>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------ footer */

export function Footer() {
  const { store, open, goToSection } = useMed();
  const t = store.tenantMeta;
  const l = store.license;
  return (
    <footer className="m-footer">
      <div className="m-wrap m-footer__grid">
        <div>
          <div className="m-footer__brand">
            <Mark size={40} />
            <div>
              <p className="m-footer__name">{t.brandName}</p>
              <p className="m-footer__addr">{t.address.line}, {t.address.city} {t.address.pin}</p>
            </div>
          </div>
          <dl className="m-ledger m-ledger--footer">
            <div><dt>Drug licence</dt><dd>{l.retail}</dd></div>
            <div><dt>Pharmacist</dt><dd>{l.pharmacistReg}</dd></div>
            <div><dt>GSTIN</dt><dd>{l.gstin}</dd></div>
          </dl>
        </div>
        <nav aria-label="Footer">
          <ul className="m-footer__links" role="list">
            {[['offers', 'Offers'], ['categories', 'Categories'], ['trust', 'Licence & trust'], ['visit', 'Visit & timings']].map(([id, label]) => (
              <li key={id}><button type="button" onClick={() => goToSection(id)}>{label}</button></li>
            ))}
            <li><button type="button" onClick={() => open('share')}>Share / QR code</button></li>
          </ul>
        </nav>
      </div>
      <div className="m-wrap m-footer__base">
        <p>{l.note}</p>
        <p>© {new Date().getFullYear()} {t.brandName}</p>
        <p className="m-footer__credit">{t.poweredBy}</p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------ announcement bar (same slot as jewellery) */

export function AnnouncementBar() {
  const { store, goToSection } = useMed();
  const a = store.announcement;
  if (!a) return null;
  return (
    <div className="m-announce">
      <p className="m-wrap">
        <span>{a.text}</span>
        <button type="button" onClick={() => goToSection(a.target)}>{a.link} <MIcon name="arrow" size={14} /></button>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------ mode dock (Launch spotlight ↔ full store) */

export function ModeDock() {
  const { store, mode, setMode, offersVisible, setOffersVisible } = useMed();
  return (
    <div className="m-dock-wrap">
      <nav className="m-dock" aria-label="Page view">
        <div className="m-dock__seg" role="group" aria-label="Page view">
          {[['spotlight', store.modeConfig.labels.spotlight], ['store', store.modeConfig.labels.store]].map(([id, label]) => (
            <button key={id} type="button" className={`m-dock__btn ${mode === id ? 'is-on' : ''}`} aria-pressed={mode === id} onClick={() => mode !== id && setMode(id)}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" className={`m-dock__switch ${offersVisible ? 'is-on' : ''}`} aria-pressed={offersVisible} onClick={() => setOffersVisible(!offersVisible)}>
          <span aria-hidden="true" /> Offers
        </button>
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------ product quick view (bottom sheet) */

export function QuickView() {
  const { store, overlay, close, saved, toggleSaved } = useMed();
  const isOpen = overlay.name === 'quick';
  const p = store.catalogue.find((x) => x.sku === overlay.data?.sku);
  if (!p) return null;
  const cat = store.categories.find((c) => c.id === p.category);
  const liked = saved.has(p.sku);
  return (
    <Dialog open={isOpen} onClose={close} title={cat?.name ?? 'Item'} variant="center">
      <div className="m-qv">
        <div className={`m-qv__media ${p.image ? '' : 'is-icon'}`}>
          {p.image ? <img src={p.image.replace('/medical/p-', '/medical/cut/p-')} alt={p.name} /> : <MIcon name={p.icon} size={64} stroke={1.4} />}
        </div>
        <h3 className="m-qv__name">{p.name}</h3>
        <p className="m-qv__spec">{p.spec}</p>
        {p.tag ? <p className="m-pill m-pill--soft">{p.tag}</p> : null}
        <ul className="m-qv__points" role="list">
          <li><MIcon name="check" size={18} /> Stock and brand options confirmed on WhatsApp</li>
          <li><MIcon name="truck" size={18} /> Free delivery within 3 km</li>
          <li><MIcon name="user" size={18} /> First-use demo at the counter for devices</li>
        </ul>
        <div className="m-qv__actions">
          <a className="m-btn m-btn--wa m-btn--lg m-btn--block" href={productWa(store, p)} target="_blank" rel="noopener noreferrer" onClick={() => track('med_product_wa', { sku: p.sku, from: 'quick' })}>
            <MIcon name="whatsapp" size={20} /> Enquire on WhatsApp
          </a>
          <button type="button" className={`m-btn m-btn--soft m-btn--lg ${liked ? 'is-liked' : ''}`} aria-pressed={liked} onClick={() => toggleSaved(p.sku)} aria-label={liked ? 'Remove from saved' : 'Save item'}>
            <MIcon name="heart" size={20} />
          </button>
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------ phone tab bar */

export function Tabs() {
  const { store, overlay, goToSection } = useMed();
  const location = useLocation();
  const [active, setActive] = useState('top');
  useEffect(() => {
    const on = () => {
      const mid = window.innerHeight * 0.45;
      setActive(['top', 'offers', 'categories', 'catalogue', 'visit'].find((id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.top <= mid && r.bottom >= mid; }) ?? '');
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (location.pathname.includes('/offer/')) return null;
  const items = [['top', 'Home', 'store'], ['categories', 'Items', 'pulse'], ['parchi', 'Parchi', 'rx'], ['offers', 'Offers', 'gift']];
  return (
    <nav className="m-dockbar" aria-label="Main" data-hidden={Boolean(overlay.name)}>
      {items.map(([id, label, icon]) => <button key={id} type="button" className={`${id === 'parchi' ? 'm-dockbar__main' : ''} ${active === id || (id === 'categories' && active === 'catalogue') ? 'is-on' : ''}`} onClick={() => goToSection(id)}><MIcon name={icon} size={id === 'parchi' ? 26 : 23} /><span>{label}</span></button>)}
      <a href={store.tenantMeta.phoneHref} onClick={() => track('med_call', { from: 'tabs' })}><MIcon name="phone" size={23} /><span>Call</span></a>
    </nav>
  );
}
