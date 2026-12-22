import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useGiftState } from '../../opening/giftState.jsx';
import { haptic } from '../../lib/haptics.js';
import { generalEnquiryLink } from '../../lib/whatsapp.js';

/** Phone tab bar. The raised middle action is the opening gift, so it stays one thumb-tap away on every screen. */
export default function JewelTabs() {
  const { store, theme, stage, mode, offers, overlay, openDrawTheater, drawTemplate, navigateToSection } = useApp();
  const { gift } = useGiftState(drawTemplate);
  const location = useLocation();
  const [active, setActive] = useState('top');
  useEffect(() => {
    const ids = ['top', 'collection', 'offers', 'browse'];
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
  const grand = theme === 'grand-opening';
  const invite = grand && mode === 'spotlight' && stage === 'invite';
  const tap = (fn) => () => { haptic('light'); fn(); };
  return (
    <nav className="jw-tabs" aria-label="Main" data-hidden={Boolean(overlay.name)}>
      <button type="button" className={active === 'top' ? 'is-on' : ''} onClick={tap(() => window.scrollTo({ top: 0, behavior: 'smooth' }))}><Icon name="diamond" size={22} /><span>Showroom</span></button>
      <button type="button" className={active === 'collection' ? 'is-on' : ''} onClick={tap(() => navigateToSection('collection'))}><Icon name="ring" size={22} /><span>Gehne</span></button>
      {store.luckyBoxModule?.enabled && !invite ? (
        <button type="button" className="jw-tabs__main" onClick={tap(() => (grand ? openDrawTheater(gift ? 'view' : drawTemplate) : navigateToSection('lucky-draw')))}><Icon name="gift" size={25} /><span>{gift ? 'Mera gift' : 'Gift'}</span></button>
      ) : null}
      {offers.length && !invite ? <button type="button" className={active === 'offers' ? 'is-on' : ''} onClick={tap(() => navigateToSection('offers'))}><Icon name="sparkle" size={22} /><span>Offers</span></button> : <button type="button" onClick={tap(() => navigateToSection('visit'))}><Icon name="pin" size={22} /><span>Raasta</span></button>}
      <a href={generalEnquiryLink(store)} target="_blank" rel="noopener noreferrer" onClick={() => haptic('medium')}><Icon name="whatsapp" size={22} /><span>Chat</span></a>
    </nav>
  );
}
