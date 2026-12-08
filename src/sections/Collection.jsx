import { useMemo } from 'react';
import Cutout from '../components/ui/Cutout.jsx';
import Icon from '../components/ui/Icon.jsx';
import HeartToggle from '../components/ui/HeartToggle.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { fill } from '../lib/format.js';
import { haptic } from '../lib/haptics.js';
import { productEnquiryLink } from '../lib/whatsapp.js';

function formatTypeLabel(type) {
  if (!type) return '';
  return type
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase());
}

export function ProductCard({ product, index = 0, enquireLabel }) {
  const { store, ui, openQuickView } = useApp();
  const open = () => {
    haptic('medium');
    openQuickView(product.sku);
  };
  return (
    <Reveal as="li" delay={(index % 4) * 35} variant="scale">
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
              <span>{enquireLabel ?? 'Put an Enquiry'}</span>
            </a>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** The collection: category, derived subtype, and occasion filter chips over cut-out cards. */
export default function Collection() {
  const { store, ui, filter, setFilter } = useApp();
  const c = ui.catalogue;
  const s = ui.sections.collection;

  const subtypeChoices = useMemo(() => {
    const pool =
      filter.category === 'all'
        ? store.catalogue
        : store.catalogue.filter((p) => p.category === filter.category);
    return Array.from(new Set(pool.map((p) => p.type).filter(Boolean)));
  }, [store.catalogue, filter.category]);

  const occasionChoices = ['bridal', 'daily', 'gifting'];

  const items = store.catalogue
    .filter((p) => filter.category === 'all' || p.category === filter.category)
    .filter((p) => filter.type === 'all' || p.type === filter.type)
    .filter((p) => filter.occasion === 'all' || p.occasion.includes(filter.occasion))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section id="collection" tabIndex={-1} className="section" aria-labelledby="collection-title">
      <div className="wrap">
        <Reveal className="section-head">
          <h2 id="collection-title" className="section-title">
            {s.title}
          </h2>
          <p className="section-aside">{s.aside}</p>
        </Reveal>

        <div className="chips" role="group" aria-label={ui.a11y.filters}>
          <button
            type="button"
            className={`chip ${filter.category === 'all' && filter.type === 'all' && filter.occasion === 'all' ? 'is-on' : ''}`}
            aria-pressed={filter.category === 'all' && filter.type === 'all' && filter.occasion === 'all'}
            onClick={() => {
              haptic('light');
              setFilter({ category: 'all', type: 'all', occasion: 'all' });
            }}
          >
            {c.filterAll}
          </button>

          {store.categories.map((cat) => {
            const active = filter.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`chip ${active ? 'is-on' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  haptic('light');
                  setFilter({
                    category: active ? 'all' : cat.id,
                    type: 'all',
                    occasion: filter.occasion,
                  });
                }}
              >
                {cat.name}
              </button>
            );
          })}

          {occasionChoices.map((o) => {
            const active = filter.occasion === o;
            return (
              <button
                key={o}
                type="button"
                className={`chip ${active ? 'is-on' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  haptic('light');
                  setFilter({
                    category: filter.category,
                    type: filter.type,
                    occasion: active ? 'all' : o,
                  });
                }}
              >
                {ui.labels.occasion[o]}
              </button>
            );
          })}
        </div>

        {subtypeChoices.length ? (
          <div className="chips chips--sub" role="group" aria-label="Piece type filter">
            <button
              type="button"
              className={`chip chip--sub ${filter.type === 'all' ? 'is-on' : ''}`}
              aria-pressed={filter.type === 'all'}
              onClick={() => {
                haptic('light');
                setFilter({
                  category: filter.category,
                  type: 'all',
                  occasion: filter.occasion,
                });
              }}
            >
              All types
            </button>
            {subtypeChoices.map((t) => {
              const active = filter.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  className={`chip chip--sub ${active ? 'is-on' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    haptic('light');
                    setFilter({
                      category: filter.category,
                      type: active ? 'all' : t,
                      occasion: filter.occasion,
                    });
                  }}
                >
                  {formatTypeLabel(t)}
                </button>
              );
            })}
          </div>
        ) : null}

        <p className="collection__count" aria-live="polite">
          {fill(c.count, { count: items.length })}
        </p>
        {items.length ? (
          <ul className="grid">
            {items.map((p, i) => (
              <ProductCard key={p.sku} product={p} index={i} enquireLabel="Put an Enquiry" />
            ))}
          </ul>
        ) : (
          <p className="collection__empty">{c.empty}</p>
        )}
      </div>
    </section>
  );
}
