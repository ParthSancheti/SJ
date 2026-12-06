import Sheet from '../ui/Sheet.jsx';
import Cutout from '../ui/Cutout.jsx';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { haptic } from '../../lib/haptics.js';
import { shortlistEnquiryLink } from '../../lib/whatsapp.js';
import { fill } from '../../lib/format.js';
import { findProduct } from '../../lib/product.js';

export default function ShortlistDrawer() {
  const { store, ui, overlay, close, shortlist, openQuickView } = useApp();
  const open = overlay.name === 'shortlist';
  const s = ui.shortlist;
  const items = shortlist.skus.map((sku) => findProduct(store, sku)).filter(Boolean);
  const footer = items.length ? (
    <Button href={shortlistEnquiryLink(store, items)} external icon="whatsapp" variant="accent" className="w-full">
      {s.sendAll}
    </Button>
  ) : null;

  return (
    <Sheet open={open} onClose={close} title={s.title} placement="side" footer={footer} className="sl">
      {items.length === 0 ? (
        <div className="sl__empty">
          <Icon name="heart" size={40} />
          <p className="sl__empty-title">{s.emptyTitle}</p>
          <p>{s.emptyBody}</p>
        </div>
      ) : (
        <>
          <p className="sl__count" aria-live="polite">
            {fill(s.count, { count: items.length })}
          </p>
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
        </>
      )}
    </Sheet>
  );
}
