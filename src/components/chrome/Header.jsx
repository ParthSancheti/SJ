import { useEffect, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import ThemePicker from './ThemePicker.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';
import { generalEnquiryLink } from '../../lib/whatsapp.js';
import { resolveCta } from '../../lib/cta.js';

export function AnnouncementBar() {
  const app = useApp();
  const { store } = app;
  const a = store.announcement;
  const cta = resolveCta(a.cta, store, app);
  return (
    <div className="announce">
      <p>
        <span>{a.text}</span>
        {cta ? (
          <a href={cta.href} className="announce__link" onClick={() => haptic('light')}>
            {a.cta.label}
          </a>
        ) : null}
      </p>
    </div>
  );
}

/** Simple sticky header. No tabs, no dock: logo, links, saved, theme, WhatsApp. */
export default function Header() {
  const { store, ui, shortlist, openShortlist } = useApp();
  const { tenantMeta } = store;
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const on = () => setStuck(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`header ${stuck ? 'is-stuck' : ''}`}>
      <div className="header__inner">
        <a
          href="#top"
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
        </a>

        <nav className="header__nav" aria-label={tenantMeta.brandName}>
          {ui.nav.links.map((l) => (
            <a key={l.target} href={`#${l.target}`} onClick={() => haptic('light')}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="header__actions">
          <ThemePicker />
          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              haptic('light');
              openShortlist();
            }}
            aria-label={fill(ui.a11y.savedCount, { count: shortlist.count })}
          >
            <Icon name="heart" size={20} filled={shortlist.count > 0} />
            <span className="icon-pill__text">{ui.nav.saved}</span>
            {shortlist.count > 0 ? (
              <span key={shortlist.count} className="count-badge" aria-hidden="true">
                {shortlist.count}
              </span>
            ) : null}
          </button>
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
