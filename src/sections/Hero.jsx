import { useRef, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Floaty from '../components/ui/Floaty.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useParallax } from '../hooks/useParallax.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { resolveCta } from '../lib/cta.js';

function Cta({ cta, variant }) {
  const app = useApp();
  const r = resolveCta(cta, app.store, app);
  if (!r) return null;
  return r.kind === 'link' ? (
    <Button href={r.href} external={r.external} icon={r.icon} variant={variant}>
      {cta.label}
    </Button>
  ) : (
    <Button onClick={r.run} icon={r.icon} variant={variant}>
      {cta.label}
    </Button>
  );
}

/** Optional hero loop (e.g. the Google Flow clip). Hidden until it can play; skipped under reduced motion. */
function HeroVideo({ src, poster }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();
  if (!src || failed || reduced) return null;
  return (
    <video
      className={`hero__video ${ready ? 'is-ready' : ''}`}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      aria-hidden="true"
      onCanPlay={() => setReady(true)}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * The hero is one big rounded card: the theme's photo, the headline, the launch dates
 * and three real cut-outs floating off the card edges with depth (pointer, tilt, scroll).
 */
export default function Hero() {
  const { store, themeData, cutout } = useApp();
  const h = themeData.hero;
  const ref = useRef(null);
  useParallax(ref);
  const [a, b, c] = h.floating.map((id) => cutout(id));

  return (
    <section id="top" className="hero-wrap" aria-labelledby="hero-title">
      <div className="hero" ref={ref} key={themeData.id}>
        <div className="hero__media">
          <picture>
            <source media="(max-width: 767px)" srcSet={h.image.mobile} />
            <source media="(max-width: 1100px)" srcSet={h.image.tablet} />
            <img src={h.image.desktop} alt={h.image.alt} fetchpriority="high" decoding="async" className="hero__img" />
          </picture>
          <HeroVideo src={h.video} poster={h.image.desktop} />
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
            <Cta cta={store.heroCtas.primary} variant="gold" />
            <Cta cta={store.heroCtas.secondary} variant="light" />
          </div>
        </div>

        <div className="hero__badge" aria-hidden="true">
          <strong>{store.heroBadge.top}</strong>
          <span>{store.heroBadge.bottom}</span>
        </div>

        <Floaty image={a} depth={0.9} rotate={-8} className="hero__fl hero__fl--1" eager />
        <Floaty image={b} depth={0.55} rotate={6} delay={1.2} className="hero__fl hero__fl--2" eager />
        <Floaty image={c} depth={0.35} rotate={-4} delay={2.1} className="hero__fl hero__fl--3" />
      </div>
    </section>
  );
}
