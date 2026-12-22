import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { sfx } from '../lib/sfx.js';
import { track } from '../lib/api.js';
import { getGameMeta, useGiftState } from './giftState.jsx';

/**
 * Sticky gift bar (Grand Opening theme). Appears once the hero has scrolled away,
 * so the gift is one thumb-tap away on every screen. Shows the code after unlock.
 */
export default function GiftDock() {
  const { store, theme, overlay, openDrawTheater, drawTemplate } = useApp();
  const { gift } = useGiftState(drawTemplate);
  const activeGame = getGameMeta(drawTemplate);
  const location = useLocation();
  const [show, setShow] = useState(false);
  const enabled = theme === 'grand-opening' && store.luckyBoxModule?.enabled && !location.pathname.includes('/offer/');

  useEffect(() => {
    if (!enabled) return undefined;
    let raf = 0;
    const check = () => {
      raf = 0;
      const nearEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 220;
      // the vitrine keeps its own controls along the bottom edge
      const vt = document.querySelector('.vt')?.getBoundingClientRect();
      const overVitrine = vt && vt.top < window.innerHeight - 90 && vt.bottom > window.innerHeight - 90;
      setShow(window.scrollY > window.innerHeight * 0.65 && !nearEnd && !overVitrine);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
    };
  }, [enabled]);

  if (!enabled) return null;
  const hidden = !show || Boolean(overlay.name);

  return (
    <div className={`gift-dock ${hidden ? 'is-hidden' : ''} ${gift ? 'is-unlocked' : ''}`} aria-hidden={hidden}>
      <button
        type="button"
        className="gift-dock__btn"
        tabIndex={hidden ? -1 : 0}
        onClick={() => {
          haptic('medium');
          sfx.unlock();
          track('gift_view', { from: 'dock', game: drawTemplate });
          openDrawTheater(gift ? 'view' : drawTemplate);
        }}
      >
        <span className="gift-dock__art" aria-hidden="true">
          <img src={activeGame.thumb} alt="" />
        </span>
        <span className="gift-dock__text">
          <span className="gift-dock__kicker">{gift ? `Code ${gift.code}` : `Opening gift · ${activeGame.label}`}</span>
          <span className="gift-dock__title">{gift ? gift.reward.title : `${activeGame.label} kheliye`}</span>
        </span>
        <span className="gift-dock__go">
          {gift ? 'Dekhiye' : 'Kholiye'} <Icon name="arrowRight" size={16} />
        </span>
      </button>
    </div>
  );
}
