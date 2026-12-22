import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const NONE = [];

/** Each business names its own tab, on its pages and on its offers. Matches the titles in scripts/pages.mjs. */
export function usePageTitle(title, brand, offers = NONE) {
  const { pathname } = useLocation();
  useEffect(() => {
    const id = pathname.match(/\/offer\/([^/]+)/)?.[1];
    const offer = id && offers.find((o) => o.id === id);
    document.title = offer ? `${offer.title} | ${brand}` : title;
  }, [pathname, title, brand, offers]);
}
