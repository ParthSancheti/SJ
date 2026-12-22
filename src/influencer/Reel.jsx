import { useEffect, useRef, useState } from 'react';
import Icon from '../shared/kit/icons.jsx';
import { useKit } from '../shared/kit/context.jsx';

/** Plays muted while on screen; tap for sound. Nothing autoplays under reduced motion. */
export function ReelVideo({ reel, quiet = false }) {
  const ref = useRef(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const wants = useRef(true);
  useEffect(() => {
    const v = ref.current;
    wants.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && wants.current) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const toggle = () => {
    const v = ref.current;
    wants.current = v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  return (
    <div className="i-video">
      <video ref={ref} src={reel.video} poster={reel.poster} muted={muted} loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-label={`Clip from the ${reel.place} reel`} />
      <button type="button" className="i-video__play" onClick={toggle} aria-label={playing ? 'Pause clip' : 'Play clip'}>{playing ? null : <Icon name="play" size={30} />}</button>
      {quiet ? null : <button type="button" className="i-video__sound" onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}><Icon name={muted ? 'mute' : 'sound'} size={20} /></button>}
    </div>
  );
}

export const viewsOf = (s) => Number.parseFloat(s) * (s.endsWith('M') ? 1e6 : s.endsWith('K') ? 1e3 : 1);
export const tierOf = (r) => (r.video ? 'video' : viewsOf(r.views) >= 5e5 ? 'xl' : viewsOf(r.views) >= 53e3 ? 'm' : 's');

/** One reel. Tile size follows its views; without footage the offer itself becomes the poster. */
export function ReelTile({ reel, tier = tierOf(reel) }) {
  const { saved, toggleSaved } = useKit();
  const liked = saved.has(reel.sku);
  const big = tier === 'xl' ? `${reel.views}` : reel.price;
  return (
    <article className={`i-reel i-reel--${tier} i-c-${reel.category}`}>
      {reel.video ? <ReelVideo reel={reel} /> : (
        <div className="i-reel__poster">
          <p className="i-reel__hook">{tier === 'xl' ? 'views' : reel.hook}</p>
          <p className="i-reel__big" style={{ '--n': Math.max(3.4, big.length) }}>{big}</p>
          {tier === 'xl' ? <p className="i-reel__more">{reel.hook} {reel.price}</p> : null}
        </div>
      )}
      <button type="button" className={`i-reel__save ${liked ? 'is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? `Remove ${reel.place} reel from saved` : `Save ${reel.place} reel`} onClick={() => toggleSaved(reel.sku)}><Icon name="heart" size={21} /></button>
      <a className="i-reel__foot" href={reel.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch the ${reel.place} reel on Instagram, ${reel.views} views`}>
        <span><strong>{reel.place}</strong><small>{reel.area}</small></span>
        {tier === 'xl' ? <i className="i-reel__go"><Icon name="play" size={26} /></i> : <em><Icon name="eye" size={17} />{reel.views}{reel.paid ? ', paid' : ''}</em>}
      </a>
    </article>
  );
}
