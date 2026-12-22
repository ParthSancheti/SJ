import { useCallback, useEffect, useState } from 'react';
import store from '../data/storeData.json';
import { readSavedGift } from '../lib/rewards.js';
import { art } from '../shared/games/meta.js';

export const GAMES = [
  { id: 'box', label: 'Lucky Box', line: 'Dabaye rakhiye, dhakkan khulega' },
  { id: 'wheel', label: 'Spin Wheel', line: 'Ungli se ghumaiye' },
  { id: 'slot', label: 'Jackpot', line: 'Lever kheenchiye, letters rukne dijiye' },
  { id: 'scratch', label: 'Scratch Card', line: 'Sone ki parat ghisiye' },
];

/** The game and its picture in the colours of the theme on screen. */
export function getGameMeta(id, theme = 'grand-opening') {
  const g = GAMES.find((x) => x.id === id) ?? GAMES[0];
  return { ...g, thumb: art(theme, `t-${g.id}`) };
}

const subs = new Set();
export function notifyGift() {
  subs.forEach((fn) => fn());
}

/** Saved gift for this device, live-updated across the page when a game reveals it. */
export function useGiftState(game = null) {
  const [gift, setGift] = useState(() => readSavedGift(store, game));
  useEffect(() => {
    const fn = () => setGift(readSavedGift(store, game));
    fn();
    subs.add(fn);
    const onStorage = (e) => {
      if (e.key?.startsWith('retobiz:opening-gift')) fn();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      subs.delete(fn);
      window.removeEventListener('storage', onStorage);
    };
  }, [game]);
  const refresh = useCallback(() => notifyGift(), []);
  return { gift, refresh };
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
