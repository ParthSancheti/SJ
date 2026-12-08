import { useCallback, useEffect, useState } from 'react';
import store from '../data/storeData.json';
import { readAllSavedGifts } from '../lib/rewards.js';

export const GAMES = [
  {
    id: 'box',
    label: 'Lucky Box',
    line: '3 tap, aur dhakkan khulega',
    thumb: '/assets/opening/gift-box-200.webp',
    action: 'Kholiye',
    revealBadge: '3D Velvet Box Unlocked',
    revealTitle: 'Box khul gaya!',
  },
  {
    id: 'wheel',
    label: 'Spin Wheel',
    line: 'Ghumaiye, cut-cut sunte rahiye',
    thumb: '/assets/opening/wheel-200.webp',
    action: 'Ghumaiye',
    revealBadge: 'Fortune Wheel Landed',
    revealTitle: 'Wheel ruk gaya!',
  },
  {
    id: 'scratch',
    label: 'Scratch Card',
    line: 'Sone ki parat ghisiye',
    thumb: '/assets/opening/scratch-200.webp',
    action: 'Ghisiye',
    revealBadge: '24K Foil Pass Scratched',
    revealTitle: 'Parat hat gayi!',
  },
];

const subs = new Set();
export function notifyGift() {
  subs.forEach((fn) => fn());
}

/** Per-game saved gifts for this device, live-updated across the page when any mode reveals a reward. */
export function useGiftState(game) {
  const [gifts, setGifts] = useState(() => readAllSavedGifts(store));
  useEffect(() => {
    const fn = () => setGifts(readAllSavedGifts(store));
    subs.add(fn);
    const onStorage = (e) => {
      if (e.key?.startsWith('retobiz:opening-gift')) fn();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      subs.delete(fn);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const refresh = useCallback(() => notifyGift(), []);
  const giftFor = useCallback((id) => gifts[id] ?? null, [gifts]);
  const gift = game ? gifts[game] ?? null : gifts.box ?? gifts.wheel ?? gifts.scratch ?? null;
  const unlockedCount = Object.values(gifts).filter(Boolean).length;
  return { gift, gifts, giftFor, unlockedCount, refresh };
}

const GLYPHS = {
  diamond: 'M6 4h12l3.5 5L12 21 2.5 9zM2.5 9h19M9 4l-2 5 5 12 5-12-2-5',
  gift: 'M4.5 10.5h15V20h-15zM3.5 7.5h17v3h-17zM12 7.5V20M12 7.5C10.8 5 7.5 4.4 7.5 6.2c0 1.3 2.6 1.3 4.5 1.3zm0 0c1.2-2.5 4.5-3.1 4.5-1.3 0 1.3-2.6 1.3-4.5 1.3z',
  coin: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM10.5 9.5h3M10 12h4M10.5 14.5h3',
  scale: 'M12 4v16M7 20h10M4.5 8h15M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z',
};

export function PrizeGlyph({ icon = 'gift' }) {
  return (
    <span className="prize-glyph" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={GLYPHS[icon] ?? GLYPHS.gift} />
      </svg>
    </span>
  );
}
