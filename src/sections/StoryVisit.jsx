import { useId, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import Cutout from '../components/ui/Cutout.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useApp } from '../context/AppContext.jsx';
import { resolveCta } from '../lib/cta.js';
import { fill, formatTime } from '../lib/format.js';
import { haptic } from '../lib/haptics.js';

const SOCIAL_ICON = {
  instagram: 'camera',
  facebook: 'globe',
  youtube: 'play',
  google: 'pin',
};

/** Brand story + reviews. Placeholder reviews show (outlined) in dev only. */
export function Story() {
  const { store, ui, theme, themeData, cutout } = useApp();
  const st = store.brandStory;
  const reviews = store.reviews.filter((r) => import.meta.env.DEV || !r.isPlaceholder);
  const isSpecial = theme === 'grand-opening';
  return (
    <section className="section" aria-labelledby="story-title">
      <div className="wrap">
        <div className="story">
          <Reveal variant="scale" className={`story__art ${isSpecial ? 'story__art--gallery' : ''}`}>
            {isSpecial ? (
              <div className="se-story-mosaic">
                <img
                  src="/assets/special/opening-portrait.webp"
                  alt="Indian woman wearing diamond solitaire necklace and holding gift box inside the Shubham Jewellers showroom"
                  loading="lazy"
                />
              </div>
            ) : (
              <Cutout image={cutout(themeData.hero.floating[0])} decorative sizes="320px" className="story__piece" />
            )}
          </Reveal>
          <Reveal delay={70} className="story__text">
            <p className="pill pill--soft">{st.eyebrow}</p>
            <h2 id="story-title" className="section-title">
              {st.title}
            </h2>
            {st.paragraphs.map((p) => (
              <p key={p} className="story__p">
                {p}
              </p>
            ))}
            <p className="story__sign">{st.signature}</p>
          </Reveal>
        </div>
        {reviews.length ? (
          <Reveal className="reviews">
            <h3 className="reviews__title">{ui.sections.story.reviewsTitle}</h3>
            <ul className="reviews__list">
              {reviews.map((r) => (
                <li key={r.id} className={`review ${r.isPlaceholder ? 'is-placeholder' : ''}`}>
                  {r.isPlaceholder ? <p className="review__flag">{ui.reviews.placeholderNote}</p> : null}
                  <p className="review__stars" role="img" aria-label={fill(ui.reviews.ratingLabel, { rating: r.rating })}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Icon key={i} name="star" size={16} filled={i < r.rating} />
                    ))}
                  </p>
                  <p className="review__text">{r.text}</p>
                  <p className="review__who">
                    <strong>{r.author}</strong> <span>{r.locality}</span>
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

/** Visit us: address, hours, serviceReach, approved social links, optional newsletter preview, map & WhatsApp. */
export function Visit() {
  const app = useApp();
  const { store, ui } = app;
  const { tenantMeta, connect, serviceReach, newsletter } = store;
  const s = ui.sections.visit;
  const approvedSocials = (tenantMeta.socials ?? []).filter((item) => Boolean(item.url && item.url.trim()));

  const nlId = useId();
  const [nlEmail, setNlEmail] = useState('');
  const [nlConsent, setNlConsent] = useState(false);
  const [nlStatus, setNlStatus] = useState('idle');

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!nlConsent || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nlEmail.trim())) {
      setNlStatus('error');
      return;
    }
    haptic('success');
    setNlStatus('done');
    setNlEmail('');
  };

  return (
    <section id="visit" className="section" aria-labelledby="visit-title">
      <div className="wrap">
        <div className="visit">
          <Reveal className="visit__text">
            <h2 id="visit-title" className="section-title">
              {connect.title}
            </h2>
            <p className="visit__body">{connect.body}</p>
            {serviceReach ? (
              <div className="visit__reach">
                <h3>{serviceReach.title}</h3>
                <p>{serviceReach.body}</p>
              </div>
            ) : null}
            <dl className="visit__facts">
              <div>
                <dt>{s.addressLabel}</dt>
                <dd>{tenantMeta.address.display || 'Shivaji Chowk, Satpur Lane, Sinnar, Nashik'}</dd>
              </div>
              <div>
                <dt>{s.hoursLabel}</dt>
                <dd>
                  {tenantMeta.hours.map((h) => (
                    <span key={h.days}>
                      {h.days}, {formatTime(h.open)} – {formatTime(h.close)}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <div className="visit__ctas">
              {connect.ctas.map((cta, i) => {
                const r = resolveCta(cta, store, app);
                return r ? (
                  <Button key={cta.label} href={r.href} external={r.external} icon={r.icon} variant={i === 1 ? 'accent' : 'outline'}>
                    {cta.label}
                  </Button>
                ) : null;
              })}
            </div>
            {approvedSocials.length ? (
              <div className="visit__socials" aria-label="Social links">
                {approvedSocials.map((soc) => (
                  <a
                    key={soc.platform}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="visit__social"
                    onClick={() => haptic('light')}
                  >
                    <Icon name={SOCIAL_ICON[soc.platform] ?? 'globe'} size={16} />
                    <span>{ui.labels.social?.[soc.platform] ?? soc.platform}</span>
                  </a>
                ))}
              </div>
            ) : null}
            {newsletter?.enabled ? (
              <form className="visit__newsletter" onSubmit={handleNewsletter} noValidate>
                <label htmlFor={nlId} className="visit__nl-label">
                  {newsletter.label}
                </label>
                {nlStatus === 'done' ? (
                  <p className="visit__nl-done" role="status">
                    Preview confirmed locally · no data collected.
                  </p>
                ) : (
                  <>
                    <div className="visit__nl-row">
                      <input
                        id={nlId}
                        type="email"
                        value={nlEmail}
                        onChange={(e) => setNlEmail(e.target.value)}
                        placeholder="name@example.com"
                      />
                      <Button type="submit" variant="outline" size="sm">
                        Subscribe
                      </Button>
                    </div>
                    <label className="visit__nl-consent">
                      <input
                        type="checkbox"
                        checked={nlConsent}
                        onChange={(e) => setNlConsent(e.target.checked)}
                      />
                      <span>{newsletter.consent}</span>
                    </label>
                    {nlStatus === 'error' ? (
                      <p className="field__error" role="alert">
                        Enter a valid email and tick consent.
                      </p>
                    ) : null}
                  </>
                )}
              </form>
            ) : null}
          </Reveal>
          <Reveal delay={80} variant="scale">
            <a
              className="visit__map"
              href={tenantMeta.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.mapLabel}
              onClick={() => haptic('light')}
            >
              <span className="visit__roads" aria-hidden="true" />
              <span className="visit__pin" aria-hidden="true">
                <Icon name="pin" size={34} />
              </span>
              <span className="visit__label">
                <strong>{tenantMeta.brandName}</strong>
                <span>{tenantMeta.address.display || 'Shivaji Chowk, Satpur Lane, Sinnar, Nashik'}</span>
              </span>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
