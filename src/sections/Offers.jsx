import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Button from '../components/ui/Button.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';
import { resolveCta } from '../lib/cta.js';
import { isCurrent } from '../lib/format.js';
import { useRef } from 'react';

function OfferCard({ offer, delay = 0 }) {
  const app = useApp();
  const ref = useRef(null);
  useParallax(ref);
  const r = resolveCta(offer.cta, app.store, app, { offer });
  const pieces = offer.visual.map((id) => app.cutout(id));
  return (
    <Reveal as="div" delay={delay} className={`offer-wrap offer-wrap--${offer.size}`}>
      <article ref={ref} className={`offer offer--${offer.size} offer--${offer.type}`}>
        <div className="offer__text">
          <p className="offer__kicker">{offer.kicker}</p>
          <h3 className="offer__title">{offer.title}</h3>
          <p className="offer__desc">{offer.description}</p>
          <div className="offer__actions">
            {offer.pill ? <span className="pill pill--white">{offer.pill}</span> : null}
            {r ? (
              <Button
                href={r.kind === 'link' ? r.href : undefined}
                onClick={r.kind === 'action' ? r.run : undefined}
                external={r.external}
                icon="arrowRight"
                iconPosition="end"
                variant={offer.size === 'large' ? 'dark' : 'white'}
                size={offer.size === 'large' ? 'md' : 'sm'}
              >
                {offer.cta.label}
              </Button>
            ) : null}
          </div>
        </div>
        {offer.badge ? (
          <div className="offer__badge" aria-hidden="true">
            <strong>{offer.badge.value}</strong>
            <span>{offer.badge.label}</span>
          </div>
        ) : null}
        <div className="offer__stage" aria-hidden="true">
          <span className="offer__halo" />
          {pieces.map((p, i) => (
            <Floaty key={p?.id ?? i} image={p} depth={i === 0 ? 0.6 : 0.95} rotate={i === 0 ? -6 : 14} delay={i * 0.8} className={`offer__fl offer__fl--${i + 1}`} />
          ))}
        </div>
      </article>
    </Reveal>
  );
}

/** "Aaj ke Offers": one large + two small cards, cut-outs popping out (Retobiz pattern). */
export default function Offers() {
  const { store, ui } = useApp();
  const offers = store.activeOffers.filter((o) => o.isActive && isCurrent(o.validTo)).sort((a, b) => a.sortOrder - b.sortOrder);
  if (!offers.length) return null;
  const s = ui.sections.offers;
  return (
    <section id="offers" className="section" aria-labelledby="offers-title">
      <div className="wrap">
        <Reveal className="section-head">
          <h2 id="offers-title" className="section-title">
            <span className="section-title__icon" aria-hidden="true">
              <Icon name="sparkle" size={18} filled />
            </span>
            {s.title}
          </h2>
          <p className="section-aside">{s.aside}</p>
        </Reveal>
        <div className="offers-grid">
          {offers.map((o, i) => (
            <OfferCard key={o.id} offer={o} delay={i * 70} />
          ))}
        </div>
      </div>
    </section>
  );
}
