import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { haptic } from '../lib/haptics.js';
import { sfx } from '../lib/sfx.js';
import { track } from '../lib/api.js';
import { GAMES, useGiftState } from './giftState.jsx';

/**
 * Sticky gift bar (Grand Opening theme). Appears once the hero has scrolled away,
 * so the selected opening gift game (or unlocked prize) is one thumb-tap away.
 */
export default function GiftDock() {
  const { store, theme, overlay, openDrawTheater, drawTemplate } = useApp();
  const { giftFor } = useGiftState();
  const activeGame = GAMES.find((g) => g.id === drawTemplate) ?? GAMES[0];
  const gift = giftFor(activeGame.id);
  const location = useLocation();
  const [show, setShow] = useState(false);
  const enabled = theme === 'grand-opening' && store.luckyBoxModule?.enabled && !location.pathname.includes('/offer/');

  useEffect(() => {
    if (!enabled) return undefined;
    let raf = 0;
    const check = () => {
      raf = 0;
      const heroEl = document.getElementById('top');
      const pastHero = heroEl
        ? heroEl.getBoundingClientRect().bottom <= 90
        : window.scrollY > window.innerHeight * 0.85;
      const nearEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 220;
      setShow(pastHero && !nearEnd);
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
          track('gift_view', { from: 'dock', game: activeGame.id });
          openDrawTheater(activeGame.id);
        }}
      >
        <span className="gift-dock__art" aria-hidden="true">
          <img src={activeGame.thumb} alt="" />
        </span>
        <span className="gift-dock__text">
          <span className="gift-dock__kicker">
            {gift ? `${activeGame.label} · ${gift.code}` : `${activeGame.label} ready hai`}
          </span>
          <span className="gift-dock__title">
            {gift ? gift.reward.title : activeGame.line}
          </span>
        </span>
        <span className="gift-dock__go">
          {gift ? 'Dekhiye' : activeGame.action} <Icon name="arrowRight" size={16} />
        </span>
      </button>
    </div>
  );
}
