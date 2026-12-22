import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import Icon from './icons.jsx';
import { useKit } from './context.jsx';
import { fmtTime, groupedHours, openStatus, todayKey } from './hours.js';
import { VERTICALS } from '../verticals.js';
import { prefetchVertical, useSwitchVertical } from '../useSwitchVertical.js';
import { track } from '../../lib/api.js';

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

/**
 * The one contact button. With a WhatsApp number in the data it opens WhatsApp with the message
 * filled in. Without one (creators who work on DMs) it copies the message and opens the Instagram DM,
 * because Instagram links cannot carry text.
 */
export function Contact({ template = 'general', vars, text, from, className = '', icon = true, children, ...rest }) {
  const { store, message, wa, say } = useKit();
  const t = store.tenantMeta;
  const body = text ?? message(template, vars);
  const onWa = Boolean(t.whatsappNumber);
  const href = onWa ? (text ? `https://wa.me/${t.whatsappNumber}?text=${encodeURIComponent(text)}` : wa(template, vars)) : t.dmUrl;
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        track(`${store.vertical}_contact`, { from, template });
        if (!onWa) copyText(body).then((ok) => ok && say('Message copied. Paste it in the DM.'));
      }}
      {...rest}
    >
      {icon ? <Icon name={onWa ? 'whatsapp' : 'dm'} size={20} /> : null}
      {children}
    </a>
  );
}

/* ------------------------------------------------------------ dialog */

export function Dialog({ open, onClose, title, children, variant = 'center' }) {
  const ref = useRef(null);
  const prevFocus = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    prevFocus.current = document.activeElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !ref.current) return;
      const f = ref.current.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex="0"]');
      if (!f.length) return;
      const [first, last] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => (ref.current?.querySelector('[data-autofocus="first"]') ?? ref.current?.querySelector('[data-autofocus]'))?.focus());
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      prevFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={`k-dlg k-dlg--${variant}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="k-dlg__panel" role="dialog" aria-modal="true" aria-labelledby="k-dlg-title" ref={ref}>
        <div className="k-dlg__head">
          <h2 id="k-dlg-title" className="k-dlg__title">{title}</h2>
          <button type="button" className="k-iconbtn" onClick={onClose} aria-label="Close" data-autofocus><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toast() {
  const { toast } = useKit();
  return <div className={`k-toast ${toast ? 'is-on' : ''}`} role="status" aria-live="polite">{toast?.text}</div>;
}

/* ------------------------------------------------------------ open / closed */

export function StatusPill() {
  const { store } = useKit();
  const [st, setSt] = useState(() => openStatus(store.hours?.week));
  useEffect(() => {
    const t = setInterval(() => setSt(openStatus(store.hours?.week)), 60000);
    return () => clearInterval(t);
  }, [store.hours]);
  return <span className={`k-status ${st.open ? 'is-open' : ''}`}><i aria-hidden="true" />{st.label}</span>;
}

/* ------------------------------------------------------------ menu: business switcher · view · theme */

export function MenuSheet() {
  const { store, overlay, close, theme, setTheme, mode, setMode, open, offersVisible, setOffersVisible } = useKit();
  const go = useSwitchVertical();
  const pick = (id) => { close(); go(id); };
  return (
    <Dialog open={overlay.name === 'menu'} onClose={close} title="Menu" variant="side">
      <div className="k-menu">
        <section aria-labelledby="km-biz">
          <h3 id="km-biz" className="k-menu__h">Business</h3>
          <div className="k-biz" role="group" aria-label="Choose business">
            {VERTICALS.map((v) => {
              const on = v.id === store.vertical;
              return (
                <button key={v.id} type="button" className={`k-biz__btn ${on ? 'is-on' : ''}`} aria-pressed={on} onPointerEnter={() => prefetchVertical(v.id)} onClick={() => (on ? close() : pick(v.id))}>
                  <img src={v.thumb} alt="" width="96" height="96" loading="lazy" /><span><strong>{v.name}</strong><small>{v.brand}</small></span>
                </button>
              );
            })}
            <button type="button" className="k-biz__btn k-biz__btn--home" onClick={() => pick(null)}><span className="k-biz__home"><Icon name="home" size={24} /></span><span><strong>Home</strong><small>All five</small></span></button>
          </div>
        </section>
        <section aria-labelledby="km-view">
          <h3 id="km-view" className="k-menu__h">View</h3>
          <div className="k-biz k-biz--two" role="group" aria-label="Page view">
            {['spotlight', 'store'].map((m) => (
              <button key={m} type="button" className={`k-biz__btn ${mode === m ? 'is-on' : ''}`} aria-pressed={mode === m} onClick={() => { close(); setMode(m); }}><strong>{store.modeConfig.labels[m]}</strong></button>
            ))}
          </div>
          <button type="button" className="k-switch" role="switch" aria-checked={offersVisible} onClick={() => setOffersVisible(!offersVisible)}><span>{store.modeConfig.labels.offers ?? 'Offers'} dikhao</span><i aria-hidden="true" /></button>
        </section>
        <section aria-labelledby="km-theme">
          <h3 id="km-theme" className="k-menu__h">Theme</h3>
          <div className="k-themes" role="radiogroup" aria-labelledby="km-theme">
            {store.themes.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={`k-theme ${theme === t.id ? 'is-on' : ''}`} onClick={() => setTheme(t.id)}>
                <span className="k-theme__sw" style={{ '--a': t.swatch[0], '--b': t.swatch[1], '--c': t.swatch[2] }} aria-hidden="true" />
                <span><strong>{t.name}</strong><small>{t.note}</small></span>
              </button>
            ))}
          </div>
        </section>
        <button type="button" className="k-btn k-btn--line k-btn--block" onClick={() => open('share')}><Icon name="qr" /> Share this page / QR code</button>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------ saved · share */

export function SavedDrawer({ items, empty, sendTemplate = 'saved' }) {
  const { overlay, close, saved, toggleSaved } = useKit();
  const mine = items.filter((i) => saved.has(i.id));
  return (
    <Dialog open={overlay.name === 'saved'} onClose={close} title={`Saved (${mine.length})`} variant="side">
      {mine.length ? (
        <>
          <ul className="k-saved">
            {mine.map((i) => (
              <li key={i.id}>
                <div><strong>{i.title}</strong><small>{i.sub}</small></div>
                <button type="button" className="k-iconbtn" onClick={() => toggleSaved(i.id)} aria-label={`Remove ${i.title}`}><Icon name="close" /></button>
              </li>
            ))}
          </ul>
          <Contact className="k-btn k-btn--main k-btn--block" from="saved" template={sendTemplate} vars={{ list: mine.map((i, n) => `${n + 1}. ${i.title}`).join('\n') }}>Send this list</Contact>
        </>
      ) : <p className="k-empty">{empty}</p>}
    </Dialog>
  );
}

export function ShareModal() {
  const { store, overlay, close } = useKit();
  const isOpen = overlay.name === 'share';
  const base = store.tenantMeta.shareUrl.replace(/\/+$/, '');
  const url = overlay.data?.offerId ? `${base}/offer/${encodeURIComponent(overlay.data.offerId)}` : base;
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }).then(setSvg).catch(() => setSvg(''));
  }, [isOpen, url]);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <Dialog open={isOpen} onClose={close} title={overlay.data?.title ?? 'Share this page'}>
      <div className="k-share">
        <div className="k-share__qr" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="k-share__url">{url.replace(/^https?:\/\//, '')}</p>
        <div className="k-row">
          <button type="button" className="k-btn k-btn--line" onClick={async () => { await copyText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Icon name="copy" size={18} /> {copied ? 'Copied' : 'Copy link'}</button>
          {canShare ? <button type="button" className="k-btn k-btn--brand" onClick={() => navigator.share({ title: store.tenantMeta.brandName, url }).catch(() => {})}><Icon name="share" size={18} /> Share</button> : null}
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------ footer · hours */

export function Footer({ links, ledger = [], note }) {
  const { store, Mark, open, goToSection } = useKit();
  const t = store.tenantMeta;
  return (
    <footer className="k-footer">
      <div className="k-wrap">
        <div className="k-footer__top">
          <div className="k-footer__brand"><Mark size={46} /><div><p className="k-footer__name">{t.brandName}</p><p>{t.address.line}</p></div></div>
          <nav aria-label="Footer">
            <ul className="k-footer__links">
              {links.map(([id, label]) => <li key={id}><button type="button" onClick={() => goToSection(id)}>{label}</button></li>)}
              <li><button type="button" onClick={() => open('share')}>Share / QR</button></li>
              <li><button type="button" onClick={() => open('menu')}>Switch business</button></li>
            </ul>
          </nav>
        </div>
        {ledger.length ? <dl className="k-footer__ledger">{ledger.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : null}
        <div className="k-footer__base">{note ? <p>{note}</p> : null}<p>© {new Date().getFullYear()} {t.brandName} · {t.poweredBy}</p></div>
      </div>
    </footer>
  );
}

export function Hours() {
  const { store } = useKit();
  const today = todayKey();
  return (
    <dl className="k-hours">
      {groupedHours(store.hours.week).map(({ days, sample: d }) => (
        <div key={days[0]} className={days.includes(today) ? 'is-today' : ''}>
          <dt>{days.length > 1 ? `${days[0]} – ${days[days.length - 1]}` : days[0]}</dt>
          <dd>{fmtTime(d.open)} – {fmtTime(d.close)}{d.open2 ? <><br />{fmtTime(d.open2)} – {fmtTime(d.close2)}</> : null}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FullViewBand({ title, sub }) {
  const { setMode } = useKit();
  return (
    <section className="k-section k-section--tight" aria-label={title}>
      <div className="k-wrap"><button type="button" className="k-band" onClick={() => setMode('store')}><span><strong>{title}</strong><small>{sub}</small></span><Icon name="arrow" /></button></div>
    </section>
  );
}

/* ------------------------------------------------------------ offer card bits + detail page */

export function OfferActions({ offer, detailLabel = 'Details' }) {
  const { offerPath, saved, toggleSaved, open, scrollMemo } = useKit();
  const liked = saved.has(offer.id);
  return (
    <div className="k-actions">
      <Contact className="k-btn k-btn--main k-btn--sm" from="offer" template={offer.primary.template} vars={{ offerTitle: offer.title }}>{offer.primary.label}</Contact>
      <Link className="k-btn k-btn--quiet k-btn--sm" to={offerPath(offer.id)} onClick={() => scrollMemo.current.set('list', window.scrollY)}>{detailLabel}</Link>
      <span className="k-actions__icons">
        <button type="button" className={`k-iconbtn k-iconbtn--bare ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? `Remove ${offer.title} from saved` : `Save ${offer.title}`} onClick={() => toggleSaved(offer.id)}><Icon name="heart" size={20} /></button>
        <button type="button" className="k-iconbtn k-iconbtn--bare" aria-label={`Share ${offer.title}`} onClick={() => open('share', { offerId: offer.id, title: 'Share this' })}><Icon name="share" size={20} /></button>
      </span>
    </div>
  );
}

export function OfferPage({ renderMedia, labels = {} }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { store, basePath, offerPath, saved, toggleSaved, open, scrollMemo } = useKit();
  const offer = store.activeOffers.find((o) => o.id === id);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (offer) track(`${store.vertical}_offer_view`, { id: offer.id });
  }, [offer, store.vertical]);
  const back = () => (scrollMemo.current.has('list') && window.history.state?.idx > 0 ? navigate(-1) : navigate(basePath));

  if (!offer) {
    return (
      <section className="k-section"><div className="k-wrap">
        <h1 className="k-h2">This page has moved on</h1>
        <p className="k-lead">Ask us what is running this week.</p>
        <Link className="k-btn k-btn--brand" to={basePath}>Back</Link>
      </div></section>
    );
  }
  const d = offer.detail;
  const liked = saved.has(offer.id);
  return (
    <article className="k-detail" aria-labelledby="k-detail-title">
      <div className="k-wrap k-detail__bar">
        <button type="button" className="k-btn k-btn--quiet k-btn--sm" onClick={back}><Icon name="back" size={18} /> Back</button>
        <span>
          <button type="button" className={`k-iconbtn ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? 'Remove from saved' : 'Save'} onClick={() => toggleSaved(offer.id)}><Icon name="heart" /></button>
          <button type="button" className="k-iconbtn" aria-label="Share" onClick={() => open('share', { offerId: offer.id, title: 'Share this' })}><Icon name="share" /></button>
        </span>
      </div>
      <div className="k-wrap k-detail__grid">
        <figure className="k-detail__media">{renderMedia ? renderMedia(offer) : <img src={offer.image} alt={offer.imageAlt} />}</figure>
        <div className="k-detail__copy">
          <p className="k-kicker">{offer.kicker}</p>
          <h1 id="k-detail-title" className="k-h2">{offer.title}</h1>
          <p className="k-lead">{d.lead}</p>
          <h2 className="k-detail__h">{labels.points ?? 'What you get'}</h2>
          <ul className="k-ticks">{d.points.map((p) => <li key={p}><Icon name="check" size={18} />{p}</li>)}</ul>
          <h2 className="k-detail__h">{labels.eligibility ?? 'Who can use it'}</h2>
          <ul className="k-ticks k-ticks--muted">{d.eligibility.map((p) => <li key={p}><Icon name="user" size={18} />{p}</li>)}</ul>
          <p className="k-terms"><Icon name="info" size={18} /> {d.terms}</p>
          <Contact className="k-btn k-btn--main k-btn--lg k-btn--block" from="detail" template={offer.primary.template} vars={{ offerTitle: offer.title }}>{offer.primary.label}</Contact>
          <h2 className="k-detail__h">{labels.more ?? 'Also here'}</h2>
          <ul className="k-mini">
            {store.activeOffers.filter((o) => o.id !== offer.id).slice(0, 2).map((o) => (
              <li key={o.id}><Link to={offerPath(o.id)} replace><span><strong>{o.title}</strong><small>{o.summary}</small></span><Icon name="arrow" size={18} /></Link></li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}
