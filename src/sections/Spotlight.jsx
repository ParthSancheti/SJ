import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Vitrine from './Vitrine.jsx';
import { EditorialOffer, HeroOffer } from './Offers.jsx';
import { Visit } from './StoryVisit.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { offerDetailPath } from '../lib/offers.js';
import { getGameMeta } from '../opening/giftState.jsx';
import { GiftBand } from '../opening/OpeningPage.jsx';

function resolveAsset(val, fallback) {
  if (!val) return fallback;
  return val.startsWith('/') ? val : `/assets/special/${val}`;
}

export function GiftFeature() {
  const { store, drawTemplate, openDrawTheater } = useApp();
  if (!store.luckyBoxModule?.enabled) return null;
  const activeGame = getGameMeta(drawTemplate);

  return (
    <section id="lucky-draw" className="se-band se-gift" aria-labelledby="se-gift-title">
      <Reveal className="se-wrap se-gift__spread">
        <img src="/assets/special/opening-portrait.webp" alt="Woman in an emerald sari holding a wrapped gift" loading="lazy" />
        <div className="se-gift__copy">
          <p className="se-kicker">Showroom lucky draw · {activeGame.label}</p>
          <h2 className="se-h2" id="se-gift-title">A gift waiting to be unlocked.</h2>
          <p>Shopping for diamond jewellery worth ₹25,000 or more? Play {activeGame.label} to unlock your gift and register your qualifying showroom invoice to enter the draw.</p>
          <button type="button" className="special-hero__primary" onClick={() => {
            haptic('medium');
            openDrawTheater(drawTemplate);
          }}><Icon name="gift" size={20} /> Unlock with {activeGame.label}</button>
        </div>
      </Reveal>
    </section>
  );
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
    <section id="bharosa" tabIndex={-1} className="se-proof" aria-labelledby="se-proof-title">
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

export default function Spotlight({ hero }) {
  const { store, offers, stage, offersVisible } = useApp();
  const location = useLocation();
  const se = store.specialEdition ?? {};
  const openingOffers = offers.filter((offer) => offer.detail?.stage === 'opening' && offer.type !== 'luckyDraw');

  if (stage === 'invite') {
    return (
      <>
        {hero}
        <Vitrine title="Diamonds to see in person" />
        <Visit />
      </>
    );
  }

  return (
    <>
      {hero}
      {offersVisible && openingOffers.length > 0 && (
        <section id="offers" tabIndex={-1} className="se-band se-offer-band" aria-labelledby="opening-offers-title">
          <div className="se-wrap">
            <Reveal className="se-section-head"><h2 id="opening-offers-title" className="se-h2">Grand opening offers</h2></Reveal>
            <div className="offers-grid">
              {openingOffers.map((offer, index) => {
                const Offer = index === 0 ? HeroOffer : EditorialOffer;
                return <Offer key={offer.id} offer={offer} to={offerDetailPath(location.pathname, offer.id)}
                  originKey={`opening-${index}`} />;
              })}
            </div>
          </div>
        </section>
      )}
      <Vitrine title={se.signatureTitle || 'Signature Diamond Preview'} />
      <GiftBand />
      <GiftFeature />
      <ProofSpread />
      <Visit />
    </>
  );
}
