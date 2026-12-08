import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import { ProductCard } from './Collection.jsx';
import { EditorialOffer, HeroOffer } from './Offers.jsx';
import { Visit } from './StoryVisit.jsx';
import LuckyDraw from './LuckyDraw.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { haptic } from '../lib/haptics.js';
import { offerDetailPath } from '../lib/offers.js';

function resolveAsset(val, fallback) {
  if (!val) return fallback;
  return val.startsWith('/') ? val : `/assets/special/${val}`;
}

function ProofSpread() {
  const { store } = useApp();
  const se = store.specialEdition ?? {};
  const [benchFallback, setBenchFallback] = useState(false);
  const [profileFallback, setProfileFallback] = useState(false);

  const benchSrc = benchFallback ? '/assets/hero/emerald-1024.webp' : resolveAsset(se.craft, '/assets/hero/emerald-1024.webp');
  const profileSrc = profileFallback ? '/assets/cutouts/loose-diamond-800.webp' : resolveAsset(se.profile, '/assets/cutouts/loose-diamond-800.webp');

  const proofPillars = store.trustPillars.slice(0, 2);

  return (
    <section id="proof" className="se-proof" aria-labelledby="se-proof-title">
      <div className="se-wrap">
        <div className="se-proof__grid">
          <figure className="se-proof__bench">
            <img
              src={benchSrc}
              alt="Jeweller guiding a burnisher onto a solitaire prong at the setting bench"
              loading="lazy"
              onError={() => {
                if (!benchFallback) setBenchFallback(true);
              }}
            />
          </figure>
          <div className="se-proof__body">
            <h2 id="se-proof-title" className="se-proof__title">
              {se.craftTitle || 'Heere ki pehchaan, paas se.'}
            </h2>
            <p className="se-kicker se-kicker--paper">IGI Report &amp; BIS Hallmark</p>
            <p className="se-proof__lead">
              {se.craftBody || 'Prong ki pakad dekhiye. Phir stone ki IGI report aur gold setting ka hallmark showroom mein samajhiye.'}
            </p>
            <div className="se-proof__row">
              <figure className="se-proof__profile">
                <img
                  src={profileSrc}
                  alt="Side profile of a round brilliant diamond held in steel tweezers"
                  loading="lazy"
                  onError={() => {
                    if (!profileFallback) setProfileFallback(true);
                  }}
                />
              </figure>
              <ul className="se-proof__pillars">
                {proofPillars.map((p) => (
                  <li key={p.id} className="se-proof__pillar">
                    <span className="se-proof__icon" aria-hidden="true">
                      <Icon name={p.icon} size={20} />
                    </span>
                    <div>
                      <h3>{p.title}</h3>
                      <p>{p.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ReelItem({ reel, active, registerRef }) {
  const { cutout, openQuickView } = useApp();
  const reduced = useReducedMotion();
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const poster = cutout(reel.posterSku);
  const posterSrc = poster?.src ?? '/assets/special/diamond-profile.webp';
  const hasVideo = Boolean(reel.video) && !videoFailed;
  const videoSrc = reel.video ? resolveAsset(reel.video, null) : null;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasVideo) return;
    if (active && !reduced) {
      vid.play().catch(() => setVideoFailed(true));
    } else {
      vid.pause();
    }
  }, [active, reduced, hasVideo]);

  return (
    <article
      className="se-reel"
      ref={(el) => registerRef(reel.id, el)}
      data-reel-id={reel.id}
    >
      <div className="se-reel__media">
        <img src={posterSrc} alt={poster?.alt || reel.title} className="se-reel__poster" loading="lazy" />
        {hasVideo && videoSrc ? (
          <video
            ref={videoRef}
            className="se-reel__video"
            src={videoSrc}
            poster={posterSrc}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            onError={() => setVideoFailed(true)}
          />
        ) : null}
      </div>
      <div className="se-reel__foot">
        <h3 className="se-reel__title">{reel.title}</h3>
        <button
          type="button"
          className="se-reel__inspect"
          onClick={() => {
            haptic('light');
            openQuickView(reel.posterSku);
          }}
        >
          Piece Dekhein
        </button>
      </div>
    </article>
  );
}

function ReelsStrip() {
  const { store } = useApp();
  const reels = store.reels ?? [];
  const trackRef = useRef(null);
  const itemRefs = useRef(new Map());
  const [activeId, setActiveId] = useState(reels[0]?.id ?? null);

  const registerRef = (id, el) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  };

  useEffect(() => {
    const root = trackRef.current;
    if (!root || typeof IntersectionObserver === 'undefined' || !reels.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        }
        if (best?.target?.dataset?.reelId) {
          setActiveId(best.target.dataset.reelId);
        }
      },
      { root, threshold: [0.6] },
    );
    for (const el of itemRefs.current.values()) io.observe(el);
    return () => io.disconnect();
  }, [reels.length]);

  if (!reels.length) return null;

  return (
    <section id="reels" className="se-band se-reels" aria-labelledby="se-reels-title">
      <div className="se-wrap">
        <div className="se-section-head">
          <h2 id="se-reels-title" className="se-h2">
            Chamak aur Karigari
          </h2>
        </div>
        <div ref={trackRef} className="se-reels__track" role="region" aria-label="Showroom reels">
          {reels.map((reel) => (
            <ReelItem key={reel.id} reel={reel} active={activeId === reel.id} registerRef={registerRef} />
          ))}
        </div>
      </div>
    </section>
  );
}

const GALLERY_ITEMS = [
  {
    src: '/assets/special/opening-portrait.webp',
    caption: 'Sinnar Showroom Solitaire Campaign',
    sub: 'Emerald silk & pear solitaire pendant',
  },
  {
    src: '/assets/special/opening-gift.webp',
    caption: 'Grand Opening Gift Privilege',
    sub: 'Velvet keepsake & solitaire ring',
  },
  {
    src: '/assets/special/setting-bench.webp',
    caption: 'Artisan Six-Prong Setting',
    sub: 'Inspected under showroom loupe',
  },
  {
    src: '/assets/special/diamond-profile.webp',
    caption: 'IGI-Certified Fire & Cut',
    sub: 'Individual report verification per piece',
  },
  {
    src: '/assets/special/draw-velvet-box.webp',
    caption: 'Obsidian Brass-Trim Box',
    sub: 'Presented at every diamond preview',
  },
];

function CenteredShowroomGallery({ onPlayDraw }) {
  return (
    <section id="gallery" className="se-band se-gallery" aria-labelledby="se-gallery-title">
      <div className="se-wrap">
        <div className="se-gallery__head">
          <h2 id="se-gallery-title" className="se-h2">
            Naya Diamond Showroom, Sinnar
          </h2>
          <p className="se-gallery__sub">
            Shivaji Chowk, Satpur Lane par pehla dedicated IGI-certified diamond lounge. Private bridal viewing aur live report check ka anubhav lein.
          </p>
        </div>
        <div className="se-gallery__grid">
          {GALLERY_ITEMS.map((item, idx) => (
            <figure key={item.src} className={`se-gallery__item ${idx === 0 ? 'is-featured' : ''}`}>
              <img src={item.src} alt={item.caption} loading="lazy" />
              <figcaption>
                <strong>{item.caption}</strong>
                <span>{item.sub}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        {onPlayDraw ? (
          <div className="se-gallery__cta">
            <Button variant="gold" icon="gift" size="lg" onClick={onPlayDraw}>
              Open 3D Gift &amp; Spin Wheel ✦
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Launch Spotlight flow (Dark Obsidian + Champagne Gold throughout):
 * Hero -> Centered Showroom & Bridal Portrait Gallery -> Lucky Draw Theater -> Offers ->
 * Dark Proof Spread -> Signature Diamond Preview -> Reels -> Visit.
 */
export default function Spotlight({ hero }) {
  const { store, offers, goToFullCollection, openDrawTheater, stage } = useApp();
  const location = useLocation();
  const se = store.specialEdition ?? {};
  const openingOffers = offers.filter((offer) => offer.detail?.stage === 'opening' && offer.type !== 'luckyDraw');

  const heroOffer = useMemo(() => {
    if (!offers.length) return null;
    return offers.find((o) => o.detail?.placement === 'hero') ?? offers[0];
  }, [offers]);

  const signatureProducts = useMemo(() => {
    const picked = [];
    const seen = new Set();
    const bySku = new Map(store.catalogue.map((p) => [p.sku, p]));

    for (const sku of se.signatureSkus ?? []) {
      const item = bySku.get(sku);
      if (item && !seen.has(item.sku)) {
        seen.add(item.sku);
        picked.push(item);
      }
    }
    const diamondFill = store.catalogue.filter((p) => p.category === 'diamond');
    const restFill = store.catalogue.filter((p) => p.category !== 'diamond');
    for (const item of [...diamondFill, ...restFill]) {
      if (picked.length >= 4) break;
      if (!seen.has(item.sku)) {
        seen.add(item.sku);
        picked.push(item);
      }
    }
    return picked.slice(0, 4);
  }, [store.catalogue, se.signatureSkus]);

  return (
    <>
      {hero}
      <CenteredShowroomGallery onPlayDraw={() => { haptic('medium'); openDrawTheater('box'); }} />
      {stage === 'opening' ? <LuckyDraw /> : null}
      {stage === 'opening' && openingOffers.length ? (
        <section id="offers" className="se-band se-offer-band" aria-labelledby="opening-offers-title">
          <div className="se-wrap">
            <div className="se-gallery__head">
              <h2 id="opening-offers-title" className="se-h2">Opening Offers</h2>
            </div>
            <div className="offers-grid">
              {openingOffers.map((offer, idx) =>
                idx === 0 ? (
                  <HeroOffer
                    key={offer.id}
                    offer={offer}
                    to={offerDetailPath(location.pathname, offer.id)}
                    originKey="spotlight-opening"
                    titleAs="h3"
                  />
                ) : (
                  <EditorialOffer
                    key={offer.id}
                    offer={offer}
                    to={offerDetailPath(location.pathname, offer.id)}
                    originKey={`spotlight-opening-${idx}`}
                  />
                ),
              )}
            </div>
          </div>
        </section>
      ) : heroOffer ? (
        <section id="offers" className="se-band se-offer-band" aria-label="Showroom Offer">
          <div className="se-wrap">
            <HeroOffer
              offer={heroOffer}
              to={offerDetailPath(location.pathname, heroOffer.id)}
              originKey="spotlight"
              titleAs="h2"
            />
          </div>
        </section>
      ) : null}
      <ProofSpread />
      <section id="signature-preview" className="se-band se-signature" aria-labelledby="se-signature-title">
        <div className="se-wrap">
          <div className="se-section-head">
            <h2 id="se-signature-title" className="se-h2">
              {se.signatureTitle || 'Signature Diamond Preview'}
            </h2>
          </div>
          <ul className="grid se-signature__grid">
            {signatureProducts.map((product, i) => (
              <ProductCard key={product.sku} product={product} index={i} enquireLabel="Put an Enquiry" />
            ))}
          </ul>
          <div className="se-signature__cta">
            <Button
              variant="accent"
              size="lg"
              onClick={() => {
                haptic('medium');
                goToFullCollection();
              }}
            >
              {se.collectionCta || 'Poora Collection Dekhein →'}
            </Button>
          </div>
        </div>
      </section>
      <ReelsStrip />
      <Visit />
    </>
  );
}
