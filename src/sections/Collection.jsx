import { useMemo } from 'react';
import Cutout from '../components/ui/Cutout.jsx';
import Icon from '../components/ui/Icon.jsx';
import HeartToggle from '../components/ui/HeartToggle.jsx';
import { useApp } from '../context/AppContext.jsx';
import { fill } from '../lib/format.js';
import { productEnquiryLink } from '../lib/whatsapp.js';

function ProductCard({ product }) {
  const { store, ui, openQuickView } = useApp();
  return (
    <article className={`card card--${product.category}`}>
      <button type="button" className="card__stage" onClick={() => openQuickView(product.sku)} aria-label={`${ui.catalogue.details}: ${product.name}`}>
        <span className="card__halo" aria-hidden="true" />
        <Cutout image={product.image} decorative sizes="(min-width: 1024px) 300px, 45vw" className="card__img" />
      </button>
      {product.tag ? <span className="card__tag">{product.tag}</span> : null}
      <HeartToggle product={product} className="card__heart" />
      <div className="card__body">
        <h3 className="card__name">
          <button type="button" onClick={() => openQuickView(product.sku)}>
            {product.name}
          </button>
        </h3>
        <p className="card__meta">{product.purityTag}</p>
        <div className="card__foot">
          <span className="card__weight">{product.weightApprox}</span>
          <a className="btn btn--accent btn--xs" href={productEnquiryLink(store, product)} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={16} />
            <span>{ui.catalogue.enquire}</span>
          </a>
        </div>
      </div>
    </article>
  );
}

/** The collection: filter chips (category + occasion) over a grid of cut-out cards. */
export default function Collection() {
  const { store, ui, filter, setFilter } = useApp();
  const c = ui.catalogue;
  const s = ui.sections.collection;

  const chips = useMemo(
    () => [
      { key: 'all', label: c.filterAll, value: {} },
      ...store.categories.map((cat) => ({ key: cat.id, label: cat.name, value: { category: cat.id } })),
      ...['bridal', 'daily', 'gifting'].map((o) => ({ key: o, label: ui.labels.occasion[o], value: { occasion: o } })),
    ],
    [store, ui, c.filterAll],
  );

  const items = store.catalogue
    .filter((p) => filter.category === 'all' || p.category === filter.category)
    .filter((p) => filter.occasion === 'all' || p.occasion.includes(filter.occasion))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const isOn = (v) =>
    (v.category ?? 'all') === filter.category && (v.occasion ?? 'all') === filter.occasion;

  return (
    <section id="collection" className="section" aria-labelledby="collection-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="collection-title" className="section-title">
            {s.title}
          </h2>
          <p className="section-aside">{s.aside}</p>
        </div>
        <div className="chips" role="group" aria-label={ui.a11y.filters}>
          {chips.map((ch) => (
            <button key={ch.key} type="button" className={`chip ${isOn(ch.value) ? 'is-on' : ''}`} aria-pressed={isOn(ch.value)} onClick={() => setFilter(ch.value)}>
              {ch.label}
            </button>
          ))}
        </div>
        <p className="collection__count" aria-live="polite">
          {fill(c.count, { count: items.length })}
        </p>
        {items.length ? (
          <ul className="grid">
            {items.map((p) => (
              <li key={p.sku}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="collection__empty">{c.empty}</p>
        )}
      </div>
    </section>
  );
}
