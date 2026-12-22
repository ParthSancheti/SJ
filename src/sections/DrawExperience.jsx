import { useMemo } from 'react';
import { useApp } from '../context/AppContext.jsx';
import GameTiles from '../shared/games/GameTiles.jsx';
import { GAMES } from '../opening/giftState.jsx';
import { haptic } from '../lib/haptics.js';

const DEFAULT_CONFIG = {
  selected: 'box',
  options: ['box', 'wheel', 'slot', 'scratch'],
  partner: 'Krishna Diamond',
  giftMin: 90000,
  giftMax: 100000,
};

function formatInr(n) {
  return new Intl.NumberFormat('en-IN').format(Number(n) || 0);
}

/**
 * Rich launcher section rendered inside #lucky-draw and /offer/krishna-diamond-draw.
 * The four gift games; a tile opens the Gift Studio (src/opening/GiftStudio.jsx).
 */
export default function DrawExperience({ config, onClaim }) {
  const { theme, openDrawTheater } = useApp();
  const cfg = { ...DEFAULT_CONFIG, ...(config ?? {}) };
  const giftLabel = useMemo(
    () => `₹${formatInr(cfg.giftMin)}–₹${formatInr(cfg.giftMax)} Grand Gift`,
    [cfg.giftMin, cfg.giftMax],
  );

  return (
    <div className="draw-exp">
      <GameTiles
        look={theme}
        games={cfg.options}
        labels={Object.fromEntries(GAMES.map((g) => [g.id, g]))}
        onPick={(id) => { haptic('medium'); openDrawTheater(id); }}
      />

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
