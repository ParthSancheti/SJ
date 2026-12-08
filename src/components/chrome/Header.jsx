import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import CustomizeMenu from './CustomizeMenu.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';
import { profileHomePath } from '../../lib/offers.js';
import { generalEnquiryLink } from '../../lib/whatsapp.js';
import { resolveCta } from '../../lib/cta.js';

export function AnnouncementBar() {
  const app = useApp();
  const { store, isInviteStage, offersVisible, navigateToSection } = app;
  const suppressed = isInviteStage || !offersVisible;

  if (suppressed) {
    return (
      <div className="announce">
        <p>
          <span>Sinnar ka pehla IGI-certified diamond showroom · Opening 30 Dec</span>
          <a
            href="#visit"
            className="announce__link"
            onClick={(e) => {
              e.preventDefault();
              haptic('light');
              navigateToSection('visit');
            }}
          >
            Showroom Dekhein
          </a>
        </p>
      </div>
    );
  }

  const a = store.announcement;
  const cta = resolveCta(a.cta, store, app);
  return (
    <div className="announce">
      <p>
        <span>{a.text}</span>
        {cta ? (
          <a
            href={cta.href}
            className="announce__link"
            onClick={(e) => {
              haptic('light');
              if (a.cta?.action === 'anchor' && a.cta?.target) {
                e.preventDefault();
                navigateToSection(a.cta.target);
              }
            }}
          >
            {a.cta.label}
          </a>
        ) : null}
      </p>
    </div>
  );
}

/** Simple sticky header. Measures height for sticky ModeDock offset and supports cross-mode anchors. */
export default function Header() {
  const { store, ui, offers, shortlist, offerLikes, openShortlist, navigateToSection, theme, stage, mode } = useApp();
  const { tenantMeta } = store;
  const location = useLocation();
  const headerRef = useRef(null);
  const [stuck, setStuck] = useState(false);

  const savedTotal = shortlist.count + offerLikes.count;

  const isOfferRoute = location.pathname.includes('/offer/');
  const homePath = profileHomePath(location.pathname);
  const isSpecialInvite = theme === 'grand-opening' && mode === 'spotlight' && stage === 'invite';
  const navLinks = ui.nav.links.filter((link) => (
    isSpecialInvite ? link.target === 'visit' : link.target !== 'offers' || offers.length > 0
  ));

  useEffect(() => {
    const on = () => setStuck(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const sync = () => {
      document.documentElement.style.setProperty('--header-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header ref={headerRef} className={`header ${stuck ? 'is-stuck' : ''}`}>
      <div className="header__inner">
        {isOfferRoute ? (
          <Link
            to={`${homePath}${location.search}`}
            className="logo"
            aria-label={fill(ui.a11y.home, { brandName: tenantMeta.brandName })}
            onClick={() => haptic('light')}
          >
            <span className="logo__mark" aria-hidden="true">
              <Icon name="diamond" size={18} />
            </span>
            <span className="logo__text">
              <span className="logo__name">{tenantMeta.brandName}</span>
              <span className="logo__place">{tenantMeta.address.locality}</span>
            </span>
          </Link>
        ) : (
          <a
            href="#top"
            className="logo"
            aria-label={fill(ui.a11y.home, { brandName: tenantMeta.brandName })}
            onClick={(e) => {
              e.preventDefault();
              haptic('light');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="logo__mark" aria-hidden="true">
              <Icon name="diamond" size={18} />
            </span>
            <span className="logo__text">
              <span className="logo__name">{tenantMeta.brandName}</span>
              <span className="logo__place">{tenantMeta.address.locality}</span>
            </span>
          </a>
        )}

        <nav className="header__nav" aria-label={tenantMeta.brandName}>
          {navLinks.map((l) =>
            isOfferRoute ? (
              <Link key={l.target} to={`${homePath}${location.search}#${l.target}`} onClick={() => haptic('light')}>
                {l.label}
              </Link>
            ) : (
              <a
                key={l.target}
                href={`#${l.target}`}
                onClick={(e) => {
                  e.preventDefault();
                  haptic('light');
                  navigateToSection(l.target);
                }}
              >
                {l.label}
              </a>
            ),
          )}
        </nav>

        <div className="header__actions">
          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              haptic('light');
              openShortlist();
            }}
            aria-label={fill(ui.a11y.savedCount, { count: savedTotal })}
          >
            <Icon name="heart" size={20} filled={savedTotal > 0} />
            <span className="icon-pill__text">{ui.nav.saved}</span>
            {savedTotal > 0 ? (
              <span key={savedTotal} className="count-badge" aria-hidden="true">
                {savedTotal}
              </span>
            ) : null}
          </button>
          <CustomizeMenu />
          <a
            className="btn btn--accent btn--sm header__wa"
            href={generalEnquiryLink(store)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => haptic('medium')}
          >
            <Icon name="whatsapp" size={18} />
            <span>{ui.nav.whatsapp}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
