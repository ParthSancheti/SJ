import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import DrawExperience from './DrawExperience.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { profileHomePath, shareOfferLink } from '../lib/offers.js';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';

export default function OfferDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    store,
    ui,
    offers,
    offerLikes,
    cutout,
    openLuckyBox,
    openDrawTheater,
    drawTemplate,
    setDrawTemplate,
    allowStagePreview,
  } = useApp();
  const [copied, setCopied] = useState(false);

  const decodedId = id ? decodeURIComponent(id) : '';
  const offer = useMemo(() => offers.find((o) => o.id === decodedId) ?? null, [offers, decodedId]);
  const existsInStore = useMemo(
    () => store.activeOffers.some((o) => o.id === decodedId),
    [store.activeOffers, decodedId],
  );

  const homePath = profileHomePath(location.pathname);
  const directBackTarget = `${homePath}?mode=details#offers`;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [decodedId]);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  const handleBack = () => {
    haptic('light');
    if (location.state?.from || location.state?.originKey) {
      navigate(-1);
      return;
    }
    navigate(directBackTarget);
  };

  if (!offer) {
    return (
      <section className="offer-detail offer-detail--padded" aria-labelledby="offer-missing-title">
        <div className="wrap">
          <div className="offer-detail__empty">
            <span className="pill pill--soft">{store.tenantMeta.brandName}</span>
            <h1 id="offer-missing-title" className="offer-detail__title">
              {existsInStore ? 'Yeh offer abhi stage mein uplabdh nahi hai' : 'Yeh offer samapt ya uplabdh nahi hai'}
            </h1>
            <p className="offer-detail__copy">
              Aap hamare current offers aur poora showroom collection niche diye link se dekh sakte hain.
            </p>
            <div className="offer-detail__actions">
              <Button to={directBackTarget} icon="chevronLeft" variant="accent">
                Showroom Offers par Jaayein
              </Button>
              <Button href={buildWhatsAppUrl(store, { kind: 'general' })} external icon="whatsapp" variant="outline">
                {ui.nav.whatsapp}
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const detail = offer.detail ?? {};
  const galleryItems = (() => {
    const srcList = detail.gallery?.length ? detail.gallery : [];
    const lookupAlt = (src) => {
      const catMatch = store.catalogue.find((p) => p.image?.src === src || p.image?.srcSmall === src);
      if (catMatch?.image?.alt) return catMatch.image.alt;
      const flMatch = Object.values(store.floatingImages ?? {}).find((f) => f.src === src || f.srcSmall === src);
      if (flMatch?.alt) return flMatch.alt;
      return `${offer.title} — ${store.tenantMeta.brandName}`;
    };
    if (srcList.length) {
      return srcList.map((src) => ({ src, alt: lookupAlt(src) }));
    }
    return (offer.visual ?? [])
      .map((vid) => cutout(vid))
      .filter(Boolean)
      .map((img) => ({ src: img.src, alt: img.alt || `${offer.title} — ${store.tenantMeta.brandName}` }));
  })();

  // The hook line already says the description, so it is not printed a second time below it.
  const hook = detail.hook || offer.description;
  const paragraphs = (detail.paragraphs?.length ? detail.paragraphs : [offer.description]).filter((p) => p && p !== hook);
  const eligibility = detail.eligibility ?? [];
  const terms = detail.terms ?? [];
  const waHref = buildWhatsAppUrl(store, { kind: 'offer', offer });
  const liked = offerLikes.has(offer.id);
  const originKey = location.state?.originKey;
  const sharedLayoutId = originKey && originKey !== 'drawer' ? `offer-media-${originKey}-${offer.id}` : undefined;

  const handleShare = async () => {
    haptic('light');
    const res = await shareOfferLink(store, offer);
    if (res.ok && res.method === 'copy') {
      haptic('success');
      setCopied(true);
    }
  };

  return (
    <section className="offer-detail offer-detail--padded" aria-labelledby="offer-detail-title">
      <div className="offer-detail__sticky-top">
        <div className="wrap offer-detail__bar">
          <button type="button" className="offer-detail__back" onClick={handleBack}>
            <Icon name="chevronLeft" size={18} />
            <span>Wapas jaayein</span>
          </button>
          <div className="offer-detail__top-actions">
            <button
              type="button"
              className={`offer-detail__like ${liked ? 'is-saved' : ''}`}
              aria-pressed={liked}
              onClick={() => {
                haptic(liked ? 'light' : 'medium');
                offerLikes.toggle(offer.id);
              }}
            >
              <Icon name="heart" size={18} filled={liked} />
              <span>{liked ? 'Pasand hai' : 'Pasand'}</span>
            </button>
            <button type="button" className="offer-detail__share" onClick={handleShare}>
              <Icon name={copied ? 'check' : 'share'} size={18} />
              <span aria-live="polite">{copied ? store.shareModal.copiedLabel : ui.nav.share}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="offer-detail__layout">
          <div className="offer-detail__gallery">
            {galleryItems.map((item, idx) => (
              <motion.figure
                key={item.src}
                className="offer-detail__media"
                layoutId={idx === 0 ? sharedLayoutId : undefined}
              >
                <img src={item.src} alt={item.alt} />
              </motion.figure>
            ))}
          </div>

          <div className="offer-detail__card">
            <div className="offer-detail__meta-row">
              {offer.kicker ? <span className="pill pill--soft">{offer.kicker}</span> : null}
              {offer.badge ? (
                <span className="pill pill--gold">
                  {offer.badge.value} {offer.badge.label}
                </span>
              ) : null}
            </div>

            <h1 id="offer-detail-title" className="offer-detail__title">
              {offer.title}
            </h1>

            <p className="offer-detail__hook">{hook}</p>

            {detail.validity ? <p className="offer-detail__validity">{detail.validity}</p> : null}

            {paragraphs.length ? (
              <div className="offer-detail__copy">
                {paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            ) : null}

            {eligibility.length ? (
              <div className="offer-detail__block">
                <h2>Eligibility</h2>
                <ul className="offer-detail__list">
                  {eligibility.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {terms.length ? (
              <div className="offer-detail__block">
                <h2>Niyam aur Sharten</h2>
                <ul className="offer-detail__list">
                  {terms.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {offer.type === 'luckyDraw' && store.drawTemplates ? (
              <div className="offer-detail__block">
                <h2>Tactile Lucky Draw Preview</h2>
                <DrawExperience
                  config={store.drawTemplates}
                  selected={drawTemplate}
                  onSelect={setDrawTemplate}
                  onClaim={openLuckyBox}
                  preview={allowStagePreview}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="offer-detail__sticky-cta">
        <div className="wrap offer-detail__cta-inner">
          <Button href={waHref} external icon="whatsapp" variant="accent" className="offer-detail__wa-btn">
            WhatsApp par Enquire Karein
          </Button>
          {offer.type === 'luckyDraw' && store.luckyBoxModule?.enabled ? (
            <Button onClick={() => openDrawTheater(drawTemplate)} icon="gift" variant="gold">
              {ui.sections.lucky.cta}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
