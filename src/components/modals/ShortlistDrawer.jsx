import { Link, useLocation } from 'react-router-dom';
import Sheet from '../ui/Sheet.jsx';
import Cutout from '../ui/Cutout.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { haptic } from '../../lib/haptics.js';
import { shortlistEnquiryLink } from '../../lib/whatsapp.js';
import { fill } from '../../lib/format.js';
import { offerDetailPath } from '../../lib/offers.js';
import { findProduct } from '../../lib/product.js';

export default function ShortlistDrawer() {
  const { store, ui, overlay, close, shortlist, offerLikes, offers, cutout, openQuickView, captureOfferOrigin } = useApp();
  const location = useLocation();
  const open = overlay.name === 'shortlist';
  const s = ui.shortlist;

  const items = shortlist.skus.map((sku) => findProduct(store, sku)).filter(Boolean);
  const savedOffers = offerLikes.ids
    .map((id) => offers.find((o) => o.id === id))
    .filter(Boolean);

  const totalCount = items.length + savedOffers.length;

  const footer = items.length ? (
    <Button href={shortlistEnquiryLink(store, items)} external icon="whatsapp" variant="accent" className="w-full">
      {s.sendAll}
    </Button>
  ) : null;

  return (
    <Sheet open={open} onClose={close} title={s.title} placement="side" footer={footer} className="sl">
      {totalCount === 0 ? (
        <div className="sl__empty">
          <Icon name="heart" size={40} />
          <p className="sl__empty-title">{s.emptyTitle}</p>
          <p>{s.emptyBody}</p>
        </div>
      ) : (
        <>
          <p className="sl__count" aria-live="polite">
            {fill(s.count, { count: totalCount })}
          </p>

          {items.length ? (
            <ul className="sl__list">
              {items.map((p) => (
                <li key={p.sku} className="sl__item">
                  <button
                    type="button"
                    className={`sl__thumb card--${p.category}`}
                    onClick={() => {
                      haptic('light');
                      openQuickView(p.sku);
                    }}
                    aria-label={`${ui.catalogue.details}: ${p.name}`}
                  >
                    <Cutout image={p.image} decorative sizes="80px" />
                  </button>
                  <div>
                    <p className="sl__name">{p.name}</p>
                    <p className="sl__meta">{p.purityTag}</p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      haptic('light');
                      shortlist.remove(p.sku);
                    }}
                    aria-label={fill(ui.a11y.unsave, { name: p.name })}
                    title={s.remove}
                  >
                    <Icon name="close" size={20} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {savedOffers.length ? (
            <div className="sl__offers-group">
              <p className="sl__group-title">Saved Offers</p>
              <ul className="sl__list">
                {savedOffers.map((o) => {
                  const thumb = cutout(o.visual?.[0]);
                  const triggerId = `drawer-${o.id}`;
                  return (
                    <li key={o.id} className="sl__item sl__item--offer">
                      <Link
                        to={offerDetailPath(location.pathname, o.id)}
                        state={{ originKey: 'drawer', triggerId, offerId: o.id }}
                        className="sl__offer-link"
                        onClick={() => {
                          haptic('light');
                          captureOfferOrigin({ offerId: o.id, originKey: 'drawer', triggerId });
                          close();
                        }}
                      >
                        <span className="sl__thumb card--diamond" aria-hidden="true">
                          {thumb ? <Cutout image={thumb} decorative sizes="80px" /> : <Icon name="sparkle" size={22} />}
                        </span>
                        <div>
                          <p className="sl__name">{o.title}</p>
                          <p className="sl__meta">{o.kicker || 'Showroom Offer'}</p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => {
                          haptic('light');
                          offerLikes.remove(o.id);
                        }}
                        aria-label={fill(ui.a11y.unsave, { name: o.title })}
                        title={s.remove}
                      >
                        <Icon name="close" size={20} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
