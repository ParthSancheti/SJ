import { useMemo } from 'react';
import Cutout from '../components/ui/Cutout.jsx';
import Icon from '../components/ui/Icon.jsx';
import HeartToggle from '../components/ui/HeartToggle.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { fill } from '../lib/format.js';
import { haptic } from '../lib/haptics.js';
import { productEnquiryLink } from '../lib/whatsapp.js';

function ProductCard({ product, index }) {
  const { store, ui, openQuickView } = useApp();
  const open = () => {
    haptic('medium');
    openQuickView(product.sku);
  };
  return (
    <Reveal as="li" delay={Math.min(index, 7) * 45} variant="scale">
      <article className={`card card--${product.category}`}>
        <button type="button" className="card__stage" onClick={open} aria-label={`${ui.catalogue.details}: ${product.name}`}>
          <span className="card__halo" aria-hidden="true" />
          <Cutout image={product.image} decorative eager={index < 4} sizes="(min-width: 1024px) 300px, 45vw" className="card__img" />
        </button>
        {product.tag ? <span className="card__tag">{product.tag}</span> : null}
        <HeartToggle product={product} className="card__heart" />
        <div className="card__body">
          <h3 className="card__name">
            <button type="button" onClick={open}>
              {product.name}
            </button>
          </h3>
          <p className="card__meta">{product.purityTag}</p>
          <div className="card__foot">
            <span className="card__weight">{product.weightApprox}</span>
            <a
              className="btn btn--accent btn--xs"
              href={productEnquiryLink(store, product)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => haptic('light')}
            >
              <Icon name="whatsapp" size={16} />
              <span>{ui.catalogue.enquire}</span>
            </a>
          </div>
        </div>
      </article>
    </Reveal>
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
        <Reveal className="section-head">
          <h2 id="collection-title" className="section-title">
            {s.title}
          </h2>
          <p className="section-aside">{s.aside}</p>
        </Reveal>
        <div className="chips" role="group" aria-label={ui.a11y.filters}>
          {chips.map((ch) => (
            <button
              key={ch.key}
              type="button"
              className={`chip ${isOn(ch.value) ? 'is-on' : ''}`}
              aria-pressed={isOn(ch.value)}
              onClick={() => {
                haptic('light');
                setFilter(ch.value);
              }}
            >
              {ch.label}
            </button>
          ))}
        </div>
        <p className="collection__count" aria-live="polite">
          {fill(c.count, { count: items.length })}
        </p>
        {items.length ? (
          <ul className="grid">
            {items.map((p, i) => (
              <ProductCard key={p.sku} product={p} index={i} />
            ))}
          </ul>
        ) : (
          <p className="collection__empty">{c.empty}</p>
        )}
      </div>
    </section>
  );
}
