import { useRef, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { haptic } from '../lib/haptics.js';
import { resolveCta } from '../lib/cta.js';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';
import { GiftTicket } from '../opening/OpeningPage.jsx';

function getSaveData() {
  try {
    return Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
  } catch {
    return false;
  }
}

function Cta({ cta, variant, suppressOffers }) {
  const app = useApp();
  const safeCta =
    suppressOffers && cta?.whatsappTemplateKey === 'offerEnquiry'
      ? { label: 'Opening par Aaiye', action: 'whatsapp', target: '', whatsappTemplateKey: 'launchRsvp' }
      : cta;
  const r = resolveCta(safeCta, app.store, app);
  if (!r) return null;
  if (r.kind === 'link') {
    const isHash = r.href.startsWith('#');
    return (
      <Button
        href={r.href}
        external={r.external}
        icon={r.icon}
        variant={variant}
        onClick={
          isHash
            ? (e) => {
                e.preventDefault();
                app.navigateToSection(r.href.slice(1));
              }
            : undefined
        }
      >
        {safeCta.label}
      </Button>
    );
  }
  return (
    <Button onClick={r.run} icon={r.icon} variant={variant}>
      {safeCta.label}
    </Button>
  );
}

/** Optional hero loop (e.g. the Google Flow clip). Hidden until it can play; skipped under reduced motion. */
function HeroVideo({ videoRef, src, poster, saveData, reduced, onReady, onFail }) {
  const [ready, setReady] = useState(false);
  if (!src || reduced) return null;
  return (
    <video
      ref={videoRef}
      className={`hero__video ${ready ? 'is-ready' : ''}`}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay={!saveData}
      preload={saveData ? 'none' : 'metadata'}
      aria-hidden="true"
      onCanPlay={() => {
        setReady(true);
        onReady();
      }}
      onError={() => {
        setReady(false);
        onFail();
      }}
    />
  );
}

/**
 * The hero is one big rounded card: the theme's photo, the headline, the launch dates
 * and three real cut-outs floating off the card edges with depth (pointer, tilt, scroll).
 */
export default function Hero() {
  const { store, themeData, cutout, isInviteStage, offersVisible } = useApp();
  const h = themeData.hero;
  const ref = useRef(null);
  const videoRef = useRef(null);
  const soundVideoRef = useRef(null);
  useParallax(ref);
  const reduced = useReducedMotion();
  const saveData = getSaveData();
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoPaused, setVideoPaused] = useState(saveData);
  const [soundOpen, setSoundOpen] = useState(false);

  const [a, b, c] = h.floating.map((id) => cutout(id));
  const soundSrc = store.specialEdition?.soundInvite
    ? store.specialEdition.soundInvite.startsWith('/')
      ? store.specialEdition.soundInvite
      : `/assets/special/${store.specialEdition.soundInvite}`
    : null;
  const suppressOffers = isInviteStage || !offersVisible;

  const toggleVideo = () => {
    const vid = videoRef.current;
    if (!vid) return;
    haptic('light');
    if (vid.paused) {
      vid.play().then(() => setVideoPaused(false)).catch(() => setVideoFailed(true));
    } else {
      vid.pause();
      setVideoPaused(true);
    }
  };

  return (
    <section id="top" className="hero-wrap" aria-labelledby="hero-title">
      <div className="hero" ref={ref} key={themeData.id}>
        <div className="hero__media">
          <picture>
            <source media="(max-width: 767px)" srcSet={h.image.mobile} />
            <source media="(max-width: 1100px)" srcSet={h.image.tablet} />
            <img src={h.image.desktop} alt={h.image.alt} fetchpriority="high" decoding="async" className="hero__img" />
          </picture>
          {!videoFailed ? (
            <HeroVideo
              videoRef={videoRef}
              src={h.video}
              poster={h.image.desktop}
              saveData={saveData}
              reduced={reduced}
              onReady={() => setVideoReady(true)}
              onFail={() => setVideoFailed(true)}
            />
          ) : null}
          <span className="hero__shade" aria-hidden="true" />
        </div>

        <div className="hero__body">
          <p className="pill pill--soft hero__eyebrow">{h.eyebrow}</p>
          <h1 id="hero-title" className="hero__title">
            {h.headline}
          </h1>
          <p className="hero__sub">{h.subheadline}</p>
          <ul className="hero__dates">
            {store.launchDates.map((d) => (
              <li key={d.id}>
                <span>{d.label}</span>
                <strong>{d.displayDate}</strong>
              </li>
            ))}
          </ul>
          <div className="hero__ctas">
            <Cta cta={store.heroCtas.primary} variant="gold" suppressOffers={suppressOffers} />
            <Cta cta={store.heroCtas.secondary} variant="light" suppressOffers={suppressOffers} />
          </div>
          {isInviteStage ? null : <GiftTicket from="hero" />}
          {((h.video && !videoFailed && (videoReady || saveData) && !reduced) || soundSrc) ? (
            <div className="hero__media-controls">
              {h.video && !videoFailed && (videoReady || saveData) && !reduced ? (
                <button type="button" className="hero__media-btn" onClick={toggleVideo}>
                  {videoPaused ? 'Play loop' : 'Pause loop'}
                </button>
              ) : null}
              {soundSrc ? (
                <button
                  type="button"
                  className="hero__media-btn"
                  onClick={() => {
                    haptic('light');
                    setSoundOpen(true);
                  }}
                >
                  Invitation suniye
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="hero__badge" aria-hidden="true">
          <strong>{store.heroBadge.top}</strong>
          <span>{store.heroBadge.bottom}</span>
        </div>

        <Floaty image={a} depth={0.9} rotate={-8} className="hero__fl hero__fl--1" eager />
        <Floaty image={b} depth={0.55} rotate={6} delay={1.2} className="hero__fl hero__fl--2" eager />
        <Floaty image={c} depth={0.35} rotate={-4} delay={2.1} className="hero__fl hero__fl--3" />
      </div>

      {soundOpen && soundSrc ? (
        <div className="special-hero__sound-overlay" role="dialog" aria-modal="true" aria-label="Showroom invitation video">
          <div className="special-hero__sound-box">
            <video ref={soundVideoRef} src={soundSrc} controls autoPlay playsInline className="special-hero__sound-video" />
            <p className="special-hero__transcript">{h.headline} {h.subheadline}</p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="special-hero__sound-close"
                onClick={() => {
                  soundVideoRef.current?.pause();
                  setSoundOpen(false);
                }}
              >
                Band karein
              </button>
              <a
                className="special-hero__secondary"
                href={buildWhatsAppUrl(store, { kind: 'launch' })}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp Karein
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
