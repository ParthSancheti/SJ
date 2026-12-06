import Cutout from './Cutout.jsx';

/**
 * A floating jewellery piece. Position and size come from the parent's CSS slot
 * (className); depth (0–1) scales how far it moves with pointer, tilt and scroll,
 * which the parent writes as --px / --py / --sy (see useParallax).
 */
export default function Floaty({ image, depth = 0.5, rotate = 0, delay = 0, className = '', eager = false }) {
  if (!image) return null;
  return (
    <div className={`floaty ${className}`} style={{ '--d': depth, '--r': `${rotate}deg` }} aria-hidden="true">
      <div className="floaty__bob" style={{ animationDelay: `${delay}s` }}>
        <Cutout image={image} decorative eager={eager} sizes="(min-width: 1024px) 320px, 40vw" />
      </div>
    </div>
  );
}
