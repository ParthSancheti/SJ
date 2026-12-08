import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';
import { haptic } from '../lib/haptics.js';
import { offerDetailPath, shareOfferLink } from '../lib/offers.js';

function OfferSiblingControls({ offer }) {
  const { store, offerLikes } = useApp();
  const saved = offerLikes.has(offer.id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <div className="offer__controls">
      <button
        type="button"
        className={`offer__ctrl-btn ${saved ? 'is-saved' : ''}`}
        aria-pressed={saved}
        aria-label={saved ? `${offer.title} pasand se hatayein` : `${offer.title} pasand karein`}
        onClick={() => {
          haptic(saved ? 'light' : 'medium');
          offerLikes.toggle(offer.id);
        }}
      >
        <Icon name="heart" size={18} filled={saved} />
      </button>
      <button
        type="button"
        className="offer__ctrl-btn"
        aria-label={copied ? `${offer.title} link copy ho gaya` : `${offer.title} share karein`}
        onClick={async () => {
          haptic('light');
          const res = await shareOfferLink(store, offer);
          if (res.ok && res.method === 'copy') setCopied(true);
        }}
      >
        <Icon name={copied ? 'check' : 'share'} size={17} />
      </button>
    </div>
  );
}

function OfferVisualCard({ offer, to, originKey, variant = 'small', delay = 0, titleAs = 'h3' }) {
  const Heading = titleAs;
  const { cutout, captureOfferOrigin, activeOfferLayoutId } = useApp();
  const location = useLocation();
  const ref = useRef(null);
  useParallax(ref);
  const pieces = (offer.visual ?? []).map((id) => cutout(id)).filter(Boolean);
  const triggerId = `${originKey}-${offer.id}`;
  const cardLayoutId = `offer-media-${originKey}-${offer.id}`;
  const shareLayout = activeOfferLayoutId === cardLayoutId ? cardLayoutId : undefined;
  const sizeClass = variant === 'large' ? 'large' : 'small';

  return (
    <Reveal as="div" delay={delay} className={`offer-wrap offer-wrap--${sizeClass}`}>
      <article ref={ref} className={`offer offer--${sizeClass} offer--${offer.type}`}>
        <Link
          to={{ pathname: to, search: location.search }}
          data-offer-trigger={triggerId}
          className="offer__link"
          onClick={() => {
            haptic('light');
            captureOfferOrigin({ offerId: offer.id, originKey, triggerId });
          }}
          state={{
            from: `${location.pathname}${location.search}${location.hash}`,
            originKey,
            triggerId,
            offerId: offer.id,
          }}
        >
          <div className="offer__text">
            <p className="offer__kicker">{offer.kicker}</p>
            <Heading className="offer__title">{offer.title}</Heading>
            <p className="offer__desc">{offer.description}</p>
            <div className="offer__actions">
              {offer.pill ? <span className="pill pill--white">{offer.pill}</span> : null}
              <span className={`btn btn--${sizeClass === 'large' ? 'dark' : 'white'} btn--${sizeClass === 'large' ? 'md' : 'sm'}`}>
                <span className="btn__label">{offer.cta?.label || 'Poora dekhein'}</span>
                <Icon name="arrowRight" size={20} />
              </span>
            </div>
          </div>
          {offer.badge ? (
            <div className="offer__badge" aria-hidden="true">
              <strong>{offer.badge.value}</strong>
              <span>{offer.badge.label}</span>
            </div>
          ) : null}
          <motion.div
            className="offer__stage"
            layoutId={shareLayout}
            aria-hidden="true"
          >
            <span className="offer__halo" />
            {pieces.map((p, i) => (
              <Floaty
                key={p?.id ?? i}
                image={p}
                depth={i === 0 ? 0.6 : 0.95}
                rotate={i === 0 ? -6 : 14}
                delay={i * 0.8}
                className={`offer__fl offer__fl--${i + 1}`}
              />
            ))}
          </motion.div>
        </Link>
        <OfferSiblingControls offer={offer} />
      </article>
    </Reveal>
  );
}

export function HeroOffer({ offer, to, originKey = 'hero', titleAs = 'h3' }) {
  if (!offer) return null;
  return <OfferVisualCard offer={offer} to={to} originKey={originKey} variant="large" delay={0} titleAs={titleAs} />;
}

export function EditorialOffer({ offer, to, originKey = 'editorial' }) {
  if (!offer) return null;
  return <OfferVisualCard offer={offer} to={to} originKey={originKey} variant="small" delay={70} />;
}

export function OfferStrip({ offers, makeLink }) {
  if (!offers?.length) return null;
  return (
    <>
      {offers.map((offer, i) => {
        const res = typeof makeLink === 'function' ? makeLink(offer, i) : '';
        const to = typeof res === 'string' ? res : res?.to ?? '';
        const originKey = (typeof res === 'object' && res?.originKey) ? res.originKey : `strip-${i}`;
        return (
          <OfferVisualCard
            key={offer.id}
            offer={offer}
            to={to}
            originKey={originKey}
            variant="small"
            delay={(i + 2) * 70}
          />
        );
      })}
    </>
  );
}

/**
 * "Aaj ke Offers": shared visibleOffers selector -> one HeroOffer, one EditorialOffer,
 * and remaining offers in OfferStrip sorted by sortOrder.
 */
export default function Offers() {
  const { ui, offers } = useApp();
  const location = useLocation();
  if (!offers.length) return null;

  const s = ui.sections.offers;
  const heroOffer =
    offers.find((o) => o.detail?.placement === 'hero') ??
    offers.find((o) => o.size === 'large') ??
    offers[0];
  const remainingAfterHero = offers.filter((o) => o.id !== heroOffer?.id);
  const editorialOffer =
    remainingAfterHero.find((o) => o.detail?.placement === 'editorial') ?? remainingAfterHero[0] ?? null;
  const stripOffers = remainingAfterHero.filter((o) => o.id !== editorialOffer?.id);

  const primaryStrip = stripOffers.slice(0, 1);
  const extraStrip = stripOffers.slice(1);

  const makeLink = (offer, idx) => ({
    to: offerDetailPath(location.pathname, offer.id),
    originKey: `strip-${idx}`,
  });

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
          <HeroOffer
            offer={heroOffer}
            to={offerDetailPath(location.pathname, heroOffer.id)}
            originKey="hero"
          />
          {editorialOffer ? (
            <EditorialOffer
              offer={editorialOffer}
              to={offerDetailPath(location.pathname, editorialOffer.id)}
              originKey="editorial"
            />
          ) : null}
          <OfferStrip offers={primaryStrip} makeLink={makeLink} />
        </div>
        {extraStrip.length ? (
          <div className="offer-strip" role="region" aria-label="Aur Offers">
            <OfferStrip
              offers={extraStrip}
              makeLink={(o, i) => ({
                to: offerDetailPath(location.pathname, o.id),
                originKey: `strip-extra-${i}`,
              })}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
