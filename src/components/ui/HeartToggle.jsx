import { useRef } from 'react';
import Icon from './Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { fill } from '../../lib/format.js';
import { haptic } from '../../lib/haptics.js';

/**
 * Save / unsave a piece. <button aria-pressed>, name changes with state.
 * Bouncy spring pop + haptic feedback on toggle.
 */
export default function HeartToggle({ product, className = '', withLabel = false }) {
  const { shortlist, ui } = useApp();
  const saved = shortlist.has(product.sku);
  const ref = useRef(null);

  const label = fill(saved ? ui.a11y.unsave : ui.a11y.save, { name: product.name });

  const onClick = (e) => {
    e.stopPropagation();
    haptic(saved ? 'light' : 'medium');
    shortlist.toggle(product.sku);
    const el = ref.current;
    if (el) {
      el.classList.remove('is-popping');
      void el.offsetWidth;
      el.classList.add('is-popping');
    }
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`heart ${saved ? 'is-saved' : ''} ${withLabel ? 'heart--labelled' : ''} ${className}`}
      aria-pressed={saved}
      aria-label={withLabel ? undefined : label}
      onClick={onClick}
      onAnimationEnd={() => ref.current?.classList.remove('is-popping')}
    >
      <Icon name="heart" size={22} filled={saved} />
      {withLabel ? (
        <span>
          {saved ? ui.catalogue.saved : ui.catalogue.save}
          <span className="visually-hidden"> {product.name}</span>
        </span>
      ) : null}
    </button>
  );
}
