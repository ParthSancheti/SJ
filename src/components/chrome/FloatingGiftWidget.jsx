import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { haptic } from '../../lib/haptics.js';
import { GiftBox3D } from '../../sections/DrawExperience.jsx';

/**
 * Floating 3D bouncing Gift Box medallion widget on bottom-left corner
 * once scrolled below the hero fold on StoreProfile routes.
 */
export default function FloatingGiftWidget() {
  const { store, theme, overlay, openDrawTheater } = useApp();
  const location = useLocation();
  const isOfferRoute = location.pathname.includes('/offer/');
  const enabled = Boolean(store.luckyBoxModule?.enabled) && theme === 'grand-opening' && !isOfferRoute;
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let tid = 0;
    const check = () => {
      tid = 0;
      setPastHero(window.scrollY > 360);
    };
    check();
    const onScroll = () => {
      if (!tid) tid = window.setTimeout(check, 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (tid) window.clearTimeout(tid);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled]);

  if (!enabled || !pastHero || overlay.name) return null;

  return (
    <button
      type="button"
      className="gift-fab"
      onClick={() => {
        haptic('medium');
        openDrawTheater('box');
      }}
      aria-label="Open 3D Gift Box, Spin Wheel & Scratch Card Draw"
    >
      <span className="gift-fab__orb" aria-hidden="true">
        <GiftBox3D compact size="xs" />
      </span>
      <span className="gift-fab__tag">Gift ✦</span>
    </button>
  );
}
