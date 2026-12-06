import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import Cutout from '../components/ui/Cutout.jsx';
import { useApp } from '../context/AppContext.jsx';
import { resolveCta } from '../lib/cta.js';
import { fill, formatTime } from '../lib/format.js';

/** Brand story + reviews. Placeholder reviews show (outlined) in dev only. */
export function Story() {
  const { store, ui, themeData, cutout } = useApp();
  const st = store.brandStory;
  const reviews = store.reviews.filter((r) => import.meta.env.DEV || !r.isPlaceholder);
  return (
    <section className="section" aria-labelledby="story-title">
      <div className="wrap">
        <div className="story">
          <div className="story__art" aria-hidden="true">
            <Cutout image={cutout(themeData.hero.floating[0])} decorative sizes="320px" className="story__piece" />
          </div>
          <div className="story__text">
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
          </div>
        </div>
        {reviews.length ? (
          <div className="reviews">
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
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Visit us: address, hours, call / WhatsApp / directions, and a map card. */
export function Visit() {
  const app = useApp();
  const { store, ui } = app;
  const { tenantMeta, connect } = store;
  const s = ui.sections.visit;
  return (
    <section id="visit" className="section" aria-labelledby="visit-title">
      <div className="wrap">
        <div className="visit">
          <div className="visit__text">
            <h2 id="visit-title" className="section-title">
              {connect.title}
            </h2>
            <p className="visit__body">{connect.body}</p>
            <dl className="visit__facts">
              <div>
                <dt>{s.addressLabel}</dt>
                <dd>
                  {tenantMeta.address.line1}, {tenantMeta.address.line2}
                  <br />
                  {tenantMeta.address.locality}, {tenantMeta.address.district} {tenantMeta.address.pincode}
                </dd>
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
          </div>
          <a className="visit__map" href={tenantMeta.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={s.mapLabel}>
            <span className="visit__roads" aria-hidden="true" />
            <span className="visit__pin" aria-hidden="true">
              <Icon name="pin" size={34} />
            </span>
            <span className="visit__label">
              <strong>{tenantMeta.brandName}</strong>
              <span>{tenantMeta.address.display}</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
