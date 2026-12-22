import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useGiftState } from '../../opening/giftState.jsx';
import Dock from '../../shared/dock/Dock.jsx';
import { haptic } from '../../lib/haptics.js';
import { generalEnquiryLink } from '../../lib/whatsapp.js';

/** Phone navigation. The gift is the button beside the bar, one thumb-tap away in every theme. */
export default function JewelTabs() {
  const { store, theme, stage, mode, offers, overlay, openDrawTheater, drawTemplate, navigateToSection } = useApp();
  const { gift: saved } = useGiftState();
  const location = useLocation();
  const [active, setActive] = useState('top');
  useEffect(() => {
    const ids = ['top', 'collection', 'offers', 'browse', 'visit'];
    const on = () => {
      const mid = window.innerHeight * 0.45;
      const hit = ids.find((id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.top <= mid && r.bottom >= mid; });
      setActive(hit === 'browse' ? 'collection' : hit ?? '');
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [location.pathname, mode]);
  if (location.pathname.includes('/offer/')) return null;
  const invite = theme === 'grand-opening' && mode === 'spotlight' && stage === 'invite';
  const tap = (fn) => () => { haptic('light'); fn(); };
  const go = (id, label, icon, fn) => ({ key: id, label, icon: <Icon name={icon} size={23} />, on: active === id, onClick: tap(fn ?? (() => navigateToSection(id))) });
  const gift = store.luckyBoxModule?.enabled && !invite;
  return (
    <Dock
      hidden={Boolean(overlay.name)}
      items={[
        go('top', 'Showroom', 'diamond', () => window.scrollTo({ top: 0, behavior: 'smooth' })),
        go('collection', 'Gehne', 'ring'),
        offers.length && !invite ? go('offers', 'Offers', 'sparkle') : go('visit', 'Raasta', 'pin'),
        { key: 'chat', label: 'Chat', icon: <Icon name="whatsapp" size={23} />, href: generalEnquiryLink(store), onClick: () => haptic('medium') },
      ]}
      main={gift ? { label: 'Gift', icon: <Icon name="gift" size={25} />, onClick: tap(() => openDrawTheater(saved ? 'view' : drawTemplate)) } : null}
    />
  );
}
