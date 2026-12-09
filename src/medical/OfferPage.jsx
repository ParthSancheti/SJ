import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MIcon from './icons.jsx';
import { useMed } from './MedContext.jsx';
import { offerPath, offerWa } from './lib.js';
import { track } from '../lib/api.js';

export default function OfferPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { store, saved, toggleSaved, open, scrollMemo } = useMed();
  const offer = store.activeOffers.find((o) => o.id === id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (offer) track('med_offer_view', { id: offer.id });
  }, [offer]);

  const back = () => {
    const memo = scrollMemo.current.get('list');
    if (memo && window.history.state?.idx > 0) navigate(-1);
    else navigate('/medical');
  };

  if (!offer) {
    return (
      <section className="m-section">
        <div className="m-wrap m-narrow">
          <h1 className="m-h2">This offer has ended</h1>
          <p className="m-lead">Ask us on WhatsApp what is running at the counter this week.</p>
          <Link className="m-btn m-btn--brand" to="/medical">Back to store</Link>
        </div>
      </section>
    );
  }
  const d = offer.detail;
  const liked = saved.has(offer.id);
  const others = store.activeOffers.filter((o) => o.id !== offer.id).slice(0, 2);

  return (
    <article className="m-detail" aria-labelledby="m-detail-title">
      <div className="m-detail__bar">
        <div className="m-wrap m-detail__barrow">
          <button type="button" className="m-btn m-btn--ghost m-btn--sm" onClick={back}><MIcon name="back" size={18} /> Back</button>
          <span className="m-detail__icons">
            <button type="button" className={`m-iconbtn ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? 'Remove from saved' : 'Save offer'} onClick={() => toggleSaved(offer.id)}><MIcon name="heart" /></button>
            <button type="button" className="m-iconbtn" aria-label="Share offer" onClick={() => open('share', { offerId: offer.id, title: offer.title })}><MIcon name="share" /></button>
          </span>
        </div>
      </div>

      <div className="m-wrap m-detail__grid">
        <figure className="m-detail__media">
          <img src={offer.image} alt={offer.imageAlt} decoding="async" />
          <span className="m-badge m-badge--lg"><strong>{offer.badge}</strong><small>{offer.badgeSub}</small></span>
        </figure>
        <div className="m-detail__copy">
          <p className="m-kicker">{offer.stage === 'opening' ? 'Opening week' : 'Store offer'}</p>
          <h1 id="m-detail-title" className="m-detail__title">{offer.title}</h1>
          <p className="m-lead">{d.lead}</p>

          <h2 className="m-detail__h">What you get</h2>
          <ul className="m-ticks" role="list">
            {d.points.map((p) => <li key={p}><MIcon name="check" size={18} />{p}</li>)}
          </ul>

          <h2 className="m-detail__h">Who can use it</h2>
          <ul className="m-ticks m-ticks--muted" role="list">
            {d.eligibility.map((p) => <li key={p}><MIcon name="user" size={18} />{p}</li>)}
          </ul>

          <div className="m-terms">
            <h2 className="m-detail__h">Terms</h2>
            <p>{d.terms}</p>
            <p>{store.offerDisclaimer}</p>
          </div>

          {others.length ? (
            <>
              <h2 className="m-detail__h">Also at the counter</h2>
              <ul className="m-mini" role="list">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link to={offerPath(o.id)} replace>
                      <img src={o.image} alt="" loading="lazy" />
                      <span><strong>{o.title}</strong><small>{o.badge} {o.badgeSub}</small></span>
                      <MIcon name="arrow" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>

      <div className="m-detail__sticky">
        <div className="m-wrap m-detail__stickyrow">
          <a className="m-btn m-btn--wa m-btn--lg m-btn--block" href={offerWa(store, offer)} target="_blank" rel="noopener noreferrer" onClick={() => track('med_offer_wa', { id: offer.id, from: 'detail' })}>
            <MIcon name="whatsapp" size={22} /> {offer.primary.label}
          </a>
          <a className="m-btn m-btn--outline m-btn--lg" href={store.tenantMeta.phoneHref} aria-label="Call store"><MIcon name="phone" size={20} /></a>
        </div>
      </div>
    </article>
  );
}
