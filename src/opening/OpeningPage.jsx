import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { ProductCard } from '../sections/Collection.jsx';
import { EditorialOffer, HeroOffer } from '../sections/Offers.jsx';
import { Visit } from '../sections/StoryVisit.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { offerDetailPath } from '../lib/offers.js';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';
import { rewardPool } from '../lib/rewards.js';
import { track } from '../lib/api.js';
import { sfx } from '../lib/sfx.js';
import { GAMES, PrizeGlyph, useGiftState } from './giftState.jsx';
import { giftWhatsAppLink } from './GiftStudio.jsx';

/* ------------------------------------------------------------------ helpers */

function useCountdown(iso) {
  const target = useMemo(() => (iso ? new Date(iso).getTime() : 0), [iso]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return undefined;
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, [target]);
  if (!target) return null;
  const ms = target - now;
  if (ms <= 0) return { open: true };
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return { open: false, d, h, m };
}

function openGift(openDrawTheater, game, from) {
  haptic('medium');
  sfx.unlock();
  track('gift_view', { from, game });
  openDrawTheater(game);
}

/* ------------------------------------------------------------------ hero */

function OpeningHero({ invite }) {
  const { store, themeData, openDrawTheater, drawTemplate, navigateToSection } = useApp();
  const { giftFor } = useGiftState();
  const activeGame = GAMES.find((g) => g.id === drawTemplate) ?? GAMES[0];
  const gift = giftFor(activeGame.id);
  const cd = useCountdown(store.openingRewards?.opensAt);
  const img = themeData.hero.image;
  const prizes = rewardPool(store);

  return (
    <section className="go-hero" id="top" aria-labelledby="go-hero-title">
      <picture className="go-hero__media">
        <source media="(max-width: 767px)" srcSet={`/assets/opening/opening-portrait-720.webp 720w, ${img.mobile} 1024w`} sizes="100vw" />
        <img src={img.desktop} srcSet={`${img.tablet} 1024w, ${img.desktop} 1480w`} sizes="100vw" alt={img.alt} fetchpriority="high" decoding="async" />
      </picture>
      <div className="go-hero__veil" aria-hidden="true" />

      <div className="go-wrap go-hero__inner">
        <div className="go-hero__copy" data-enter>
          <p className="go-hero__eyebrow">
            <span className="go-dot" aria-hidden="true" />
            {invite ? 'Nimantran · 12–13 December' : 'Grand Opening · 30 December'}
            {cd && !cd.open ? <span className="go-hero__count">{cd.d} din {cd.h} ghante baaki</span> : null}
            {cd?.open ? <span className="go-hero__count">Ab khula hai</span> : null}
          </p>
          <h1 id="go-hero-title" className="go-hero__title">
            Sinnar, <em>heere</em> dekhne aaiye.
          </h1>
          <p className="go-hero__sub">
            Shubham Jewellers ka naya diamond showroom, Shivaji Chowk par.{' '}
            {invite ? 'Parivaar ke saath pehli jhalak ke liye aaiye.' : 'Aur aapke liye ek opening gift taiyaar hai.'}
          </p>
        </div>

        <div className="go-hero__dock" data-enter>
          {invite ? (
            <div className="go-hero__actions">
              <a className="go-btn go-btn--primary go-btn--lg" href={buildWhatsAppUrl(store, { kind: 'launch' })} target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" size={20} /> WhatsApp par RSVP
              </a>
              <button type="button" className="go-btn go-btn--glass go-btn--lg" onClick={() => navigateToSection('visit')}>
                <Icon name="pin" size={18} /> Raasta
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className={`go-ticket ${gift ? 'is-unlocked' : ''}`}
                onClick={() => openGift(openDrawTheater, activeGame.id, 'hero-ticket')}
              >
                <span className="go-ticket__art" aria-hidden="true">
                  <img src={activeGame.thumb} alt="" />
                </span>
                <span className="go-ticket__text">
                  <span className="go-ticket__kicker">
                    {gift ? `${activeGame.label} gift khul chuka hai` : `${activeGame.label} · 1 gift aapke naam`}
                  </span>
                  <span className="go-ticket__title">{gift ? gift.reward.title : `${activeGame.action} aur jeetiye`}</span>
                  {!gift ? (
                    <span className="go-ticket__prizes">
                      {prizes.map((p) => <span key={p.id}>{p.big}</span>)}
                    </span>
                  ) : (
                    <span className="go-ticket__code">Code {gift.code}</span>
                  )}
                </span>
                <span className="go-ticket__go" aria-hidden="true"><Icon name="arrowRight" size={20} /></span>
              </button>
              <div className="go-hero__actions">
                <button type="button" className="go-btn go-btn--primary go-btn--lg go-btn--shine" onClick={() => openGift(openDrawTheater, activeGame.id, 'hero-cta')}>
                  <Icon name="gift" size={20} /> {gift ? 'Mera gift dekhiye' : 'Apna gift kholiye'}
                </button>
                <button type="button" className="go-btn go-btn--glass go-btn--lg" onClick={() => navigateToSection('visit')}>
                  <Icon name="pin" size={18} /> Raasta
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ gift chooser */

function MiniWheel() {
  return (
    <span className="mini-wheel" aria-hidden="true">
      <span className="mini-wheel__face" />
      <span className="mini-wheel__hub" />
      <span className="mini-wheel__pin" />
    </span>
  );
}

function MiniScratch() {
  return (
    <span className="mini-scratch" aria-hidden="true">
      <span className="mini-scratch__prize">20%</span>
      <span className="mini-scratch__foil" />
      <span className="mini-scratch__coin" />
    </span>
  );
}

function MiniBox() {
  return (
    <span className="mini-box" aria-hidden="true">
      <img src="/assets/opening/gift-box-400.webp" alt="" loading="lazy" />
      <span className="mini-box__glow" />
    </span>
  );
}

const ART = { box: MiniBox, wheel: MiniWheel, scratch: MiniScratch };

function GiftBand() {
  const { store, openDrawTheater, drawTemplate, setDrawTemplate } = useApp();
  const { gifts, giftFor } = useGiftState();
  const prizes = rewardPool(store);
  const ordered = [...GAMES].sort((a, b) => (a.id === drawTemplate ? -1 : b.id === drawTemplate ? 1 : 0));
  const featuredGift = giftFor(drawTemplate) ?? gifts.box ?? gifts.wheel ?? gifts.scratch;
  const featuredMeta = GAMES.find((g) => g.id === featuredGift?.game);

  return (
    <section className="go-gifts" id="gifts" aria-labelledby="go-gifts-title">
      <div className="go-gifts__bg" aria-hidden="true" />
      <div className="go-wrap">
        <div className="go-head go-head--light">
          <p className="go-kicker">Opening gift · har visitor ke liye</p>
          <h2 id="go-gifts-title" className="go-h2">
            Teen tareeke. <em>Ek pakka gift.</em>
          </h2>
          <p className="go-lead">Jo khel pasand ho, chuniye. Gift code turant milega, aur showroom par bill mein lagega.</p>
        </div>

        {featuredGift ? (
          <div className="go-unlocked">
            <PrizeGlyph icon={featuredGift.reward.icon} />
            <div className="go-unlocked__text">
              <p className="go-unlocked__kicker">{featuredMeta?.label ?? 'Opening'} gift khul chuka hai</p>
              <p className="go-unlocked__title">{featuredGift.reward.title}</p>
              <p className="go-unlocked__code">Code <strong>{featuredGift.code}</strong></p>
            </div>
            <div className="go-unlocked__actions">
              <a className="go-btn go-btn--wa" href={giftWhatsAppLink(store, featuredGift)} target="_blank" rel="noopener noreferrer"
                onClick={() => track('reward_whatsapp', { rewardId: featuredGift.reward.id, from: 'band' })}>
                <Icon name="whatsapp" size={18} /> WhatsApp par save karein
              </a>
              <button type="button" className="go-btn go-btn--glass" onClick={() => openGift(openDrawTheater, featuredGift.game ?? 'box', 'band-view')}>
                Gift dekhiye
              </button>
            </div>
          </div>
        ) : null}

        <ul className="go-games" role="list">
          {ordered.map((g) => {
            const Art = ART[g.id];
            const gameGift = giftFor(g.id);
            return (
              <li key={g.id}>
                <button
                  type="button"
                  className={`go-game ${g.id === drawTemplate ? 'is-featured' : ''} ${gameGift ? 'is-unlocked' : ''}`}
                  onClick={() => {
                    setDrawTemplate(g.id);
                    openGift(openDrawTheater, g.id, 'band-card');
                  }}
                >
                  <span className="go-game__art"><Art /></span>
                  <span className="go-game__body">
                    <span className="go-game__name">{g.label}</span>
                    <span className="go-game__line">{gameGift ? `Unlocked: ${gameGift.reward.title}` : g.line}</span>
                  </span>
                  <span className="go-game__cta">
                    {gameGift ? `${gameGift.reward.big} · Dekhiye` : g.action} <Icon name="arrowRight" size={16} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="go-prizes" aria-label="Jeet sakte hain">
          <p className="go-prizes__label">Gift mein mil sakta hai</p>
          <ul role="list">
            {prizes.map((p) => (
              <li key={p.id}>
                <PrizeGlyph icon={p.icon} />
                <span><strong>{p.big}</strong> {p.small}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ grand prize */

function GrandPrize() {
  const { store, openDrawTheater } = useApp();
  const m = store.luckyBoxModule;
  const dt = store.drawTemplates ?? {};
  if (!m?.enabled) return null;
  const inr = (n) => new Intl.NumberFormat('en-IN').format(n);
  return (
    <section className="go-section go-prize" id="lucky-draw" aria-labelledby="go-prize-title">
      <div className="go-wrap go-prize__grid">
        <Reveal className="go-prize__media">
          <img src="/assets/opening/grand-prize-1000.webp" srcSet="/assets/opening/grand-prize-600.webp 600w, /assets/opening/grand-prize-1000.webp 1000w" sizes="(min-width: 900px) 46vw, 92vw" alt="A diamond necklace set in a maroon velvet case beside gold and silver coins" loading="lazy" />
          <span className="go-prize__badge">
            <small>Grand gift</small>
            ₹{inr(dt.giftMin ?? 90000)}–{inr(dt.giftMax ?? 100000)}
          </span>
        </Reveal>
        <div className="go-prize__copy">
          <p className="go-kicker go-kicker--dark">{dt.partner ?? 'Krishna Diamond'} · Grand Lucky Draw</p>
          <h2 id="go-prize-title" className="go-h2 go-h2--dark">
            Ek bill. Ek coupon. <em>Ek lakh ka sapna.</em>
          </h2>
          <p className="go-lead go-lead--dark">{m.subtitle}</p>
          <ol className="go-steps">
            {m.steps.map((s) => (
              <li key={s.order}>
                <span className="go-steps__n">{s.order}</span>
                <span>{s.label}</span>
              </li>
            ))}
          </ol>
          <div className="go-row">
            <button type="button" className="go-btn go-btn--primary" onClick={() => {
              haptic('medium');
              track('draw_form_open', { from: 'prize-band' });
              openDrawTheater('draw');
            }}>
              <Icon name="gift" size={18} /> Bill se entry karein
            </button>
          </div>
          <p className="go-fine">{m.termsNote}</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ offers + pieces */

function OpeningOffers() {
  const { offers, offersVisible } = useApp();
  const location = useLocation();
  const list = offers.filter((o) => o.detail?.stage === 'opening' && o.type !== 'luckyDraw');
  if (!offersVisible || !list.length) return null;
  return (
    <section id="offers" tabIndex={-1} className="go-section go-offers" aria-labelledby="go-offers-title">
      <div className="go-wrap">
        <div className="go-head">
          <p className="go-kicker go-kicker--dark">12 se 31 December</p>
          <h2 id="go-offers-title" className="go-h2 go-h2--dark">Opening offers</h2>
        </div>
        <div className="offers-grid">
          {list.map((offer, index) => {
            const Offer = index === 0 ? HeroOffer : EditorialOffer;
            return <Offer key={offer.id} offer={offer} to={offerDetailPath(location.pathname, offer.id)} originKey={`opening-${index}`} />;
          })}
        </div>
      </div>
    </section>
  );
}

function SignaturePieces({ title = 'Pehli jhalak: signature diamonds' }) {
  const { store, goToFullCollection } = useApp();
  const se = store.specialEdition ?? {};
  const products = useMemo(() => {
    const bySku = new Map(store.catalogue.map((p) => [p.sku, p]));
    const picked = (se.signatureSkus ?? []).map((s) => bySku.get(s)).filter(Boolean);
    for (const p of store.catalogue) {
      if (picked.length >= 4) break;
      if (p.category === 'diamond' && !picked.includes(p)) picked.push(p);
    }
    return picked.slice(0, 4);
  }, [store.catalogue, se.signatureSkus]);

  return (
    <section id="collection" tabIndex={-1} className="go-section go-pieces" aria-labelledby="go-pieces-title">
      <div className="go-wrap">
        <div className="go-head go-head--row">
          <div>
            <p className="go-kicker go-kicker--dark">IGI certified · BIS hallmark</p>
            <h2 id="go-pieces-title" className="go-h2 go-h2--dark">{title}</h2>
          </div>
          <button type="button" className="go-btn go-btn--outline go-hide-sm" onClick={goToFullCollection}>
            Poora collection <Icon name="arrowRight" size={16} />
          </button>
        </div>
        <ul className="grid go-pieces__grid">
          {products.map((product, i) => (
            <ProductCard key={product.sku} product={product} index={i} enquireLabel="Enquiry" />
          ))}
        </ul>
        <button type="button" className="go-btn go-btn--outline go-btn--block go-show-sm" onClick={goToFullCollection}>
          Poora collection dekhiye <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ proof + showroom */

function Proof() {
  const { store } = useApp();
  const pillars = store.trustPillars.slice(0, 3);
  return (
    <section id="bharosa" tabIndex={-1} className="go-section go-proof" aria-labelledby="go-proof-title">
      <div className="go-wrap go-proof__grid">
        <div className="go-proof__media">
          <img src="/assets/special/setting-bench.webp" alt="A jeweller setting a solitaire diamond at the bench" loading="lazy" />
          <img className="go-proof__inset" src="/assets/special/diamond-profile.webp" alt="A round brilliant diamond held in tweezers" loading="lazy" />
        </div>
        <div>
          <p className="go-kicker go-kicker--dark">Bharosa</p>
          <h2 id="go-proof-title" className="go-h2 go-h2--dark">Har heere ke saath <em>uski report.</em></h2>
          <ul className="go-proof__list" role="list">
            {pillars.map((p) => (
              <li key={p.id}>
                <span className="go-proof__icon" aria-hidden="true"><Icon name={p.icon} size={22} /></span>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ShowroomBand() {
  const { store, navigateToSection } = useApp();
  return (
    <section className="go-showroom" aria-labelledby="go-showroom-title">
      <picture>
        <source media="(max-width: 767px)" srcSet="/assets/opening/showroom-1024.webp" />
        <img src="/assets/opening/showroom-1480.webp" alt="The new showroom decorated with marigold and jasmine, a gold ribbon across the entrance" loading="lazy" />
      </picture>
      <div className="go-showroom__veil" aria-hidden="true" />
      <div className="go-wrap go-showroom__copy">
        <p className="go-kicker">{store.tenantMeta.address.display}</p>
        <h2 id="go-showroom-title" className="go-h2">Naya showroom, <em>aapke swagat mein.</em></h2>
        <div className="go-row">
          <button type="button" className="go-btn go-btn--gold" onClick={() => {
            track('directions_click', { from: 'showroom-band' });
            navigateToSection('visit');
          }}>
            <Icon name="pin" size={18} /> Raasta aur samay
          </button>
          <a className="go-btn go-btn--glass" href={buildWhatsAppUrl(store, { kind: 'launch' })} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={18} /> Opening par aaiye
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

export default function OpeningPage() {
  const { stage } = useApp();
  const invite = stage === 'invite';
  return (
    <div className="go-page">
      <OpeningHero invite={invite} />
      {invite ? null : <GiftBand />}
      {invite ? null : <OpeningOffers />}
      <SignaturePieces title={invite ? 'Showroom mein dekhiye ye heere' : undefined} />
      {invite ? null : <GrandPrize />}
      <Proof />
      <ShowroomBand />
      <Visit />
    </div>
  );
}

export { GiftBand, OpeningHero };
