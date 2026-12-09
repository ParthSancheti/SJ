import { useMemo } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';

const DEFAULT_CONFIG = {
  selected: 'box',
  options: ['box', 'wheel', 'scratch'],
  partner: 'Krishna Diamond',
  giftMin: 90000,
  giftMax: 100000,
};

function formatInr(n) {
  return new Intl.NumberFormat('en-IN').format(Number(n) || 0);
}

/**
 * Rich launcher section rendered inside #lucky-draw and /offer/krishna-diamond-draw.
 * Tapping a card opens the Gift Studio (src/opening/GiftStudio.jsx).
 */
export default function DrawExperience({ config, selected, onClaim }) {
  const { drawTemplate, openDrawTheater } = useApp();
  const cfg = { ...DEFAULT_CONFIG, ...(config ?? {}) };
  const activeId = selected || drawTemplate || cfg.selected || 'box';
  const giftLabel = useMemo(
    () => `₹${formatInr(cfg.giftMin)}–₹${formatInr(cfg.giftMax)} Grand Gift`,
    [cfg.giftMin, cfg.giftMax],
  );

  const cards = [
    {
      id: 'box',
      title: 'Lucky Box',
      desc: '3 tap, aur dhakkan khulega',
      cta: 'Kholiye',
    },
    {
      id: 'wheel',
      title: 'Spin Wheel',
      desc: 'Ghumaiye, cut-cut sunte rahiye',
      cta: 'Ghumaiye',
    },
    {
      id: 'scratch',
      title: 'Scratch Card',
      desc: 'Sone ki parat ghisiye',
      cta: 'Ghisiye',
    },
  ].filter((c) => cfg.options.includes(c.id));

  const activeCard = cards.find((c) => c.id === activeId) ?? cards[0];
  const visibleCards = activeCard ? [activeCard] : [];

  return (
    <div className="draw-exp">
      <div className="draw-choices draw-choices--single">
        {visibleCards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`draw-choice draw-choice--${card.id}`}
            onClick={() => {
              haptic('medium');
              openDrawTheater(card.id);
            }}
          >
            <span className={`draw-choice__preview draw-choice__preview--${card.id}`} aria-hidden="true">
              <img src={`/assets/opening/${card.id === 'box' ? 'gift-box' : card.id}-200.webp`} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} />
            </span>
            <span className="draw-choice__meta">
              <strong>{card.title}</strong>
              <span>{card.desc}</span>
            </span>
            <span className="draw-choice__cta">{card.cta} →</span>
          </button>
        ))}
      </div>

      <p className="draw-exp__summary">
        ₹25,000+ diamond kharidi = 1 coupon · {cfg.partner} grand gift {giftLabel.replace(' Grand Gift', '')}
      </p>

      {onClaim ? (
        <div className="draw-exp__direct">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              haptic('light');
              onClaim(cfg.selected);
            }}
          >
            Bill se draw entry karein
          </button>
        </div>
      ) : null}
    </div>
  );
}
