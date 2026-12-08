import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';
import { profileHomePath } from '../../lib/offers.js';
import { generalEnquiryLink } from '../../lib/whatsapp.js';

/** Footer with the single Retobiz credit, plus the mobile WhatsApp button. */
export default function Footer() {
  const { store, ui, offers, openShare, navigateToSection } = useApp();
  const { tenantMeta } = store;
  const location = useLocation();
  const isOfferRoute = location.pathname.includes('/offer/');
  const homePath = profileHomePath(location.pathname);
  const navLinks = ui.nav.links.filter((l) => l.target !== 'offers' || offers.length > 0);

  return (
    <>
      <footer className={`footer ${isOfferRoute ? 'footer--with-cta' : ''}`}>
        <div className="wrap footer__inner">
          <div>
            <p className="footer__brand">{tenantMeta.brandName}</p>
            <p className="footer__muted">{tenantMeta.address.display}</p>
          </div>
          <div className="footer__links">
            {navLinks.map((l) =>
              isOfferRoute ? (
                <Link key={l.target} to={`${homePath}${location.search}#${l.target}`}>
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
            <button
              type="button"
              className="footer__share"
              onClick={() => {
                haptic('light');
                openShare();
              }}
            >
              <Icon name="share" size={16} />
              {ui.nav.share}
            </button>
          </div>
          <div className="footer__base">
            <span>{fill(ui.footer.copyright, { year: new Date().getFullYear(), brandName: tenantMeta.brandName })}</span>
            {tenantMeta.retobizCredit.url ? (
              <a href={tenantMeta.retobizCredit.url} target="_blank" rel="noopener noreferrer">
                {store.specialEdition?.credit ?? tenantMeta.retobizCredit.label}
              </a>
            ) : (
              <span>{store.specialEdition?.credit ?? tenantMeta.retobizCredit.label}</span>
            )}
          </div>
        </div>
      </footer>
      {!isOfferRoute ? (
        <a className="wa-fab" href={generalEnquiryLink(store)} target="_blank" rel="noopener noreferrer" aria-label={ui.nav.whatsapp} onClick={() => haptic('light')}>
          <Icon name="whatsapp" size={26} />
        </a>
      ) : null}
    </>
  );
}
