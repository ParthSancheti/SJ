import { useCallback, useEffect, useState } from 'react';
import { THEME_COLOR, THEME_FONTS } from '../data/themes.js';

const KEY = 'retobiz:theme';
const loaded = new Set(['shaadi']);

function loadFonts(id) {
  if (loaded.has(id)) return;
  loaded.add(id);
  const href = THEME_FONTS?.[id];
  if (!href) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.fontTheme = id;
  document.head.appendChild(link);
}

function initial(ids, fallback) {
  try {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (ids.includes(q)) return q;
    const s = localStorage.getItem(KEY);
    if (ids.includes(s)) return s;
  } catch {
    // storage blocked
  }
  return ids.includes(fallback) ? fallback : ids[0];
}

/** Active theme: ?theme= → saved choice → storeData.defaultTheme. Sets data-theme on <html>. */
export function useTheme(themes, fallback) {
  const ids = themes.map((t) => t.id);
  const [theme, setThemeState] = useState(() => initial(ids, fallback));

  useEffect(() => {
    const html = document.documentElement;
    loadFonts(theme);
    html.classList.add('is-theming');
    html.dataset.theme = theme;
    const t = window.setTimeout(() => html.classList.remove('is-theming'), 400);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme] ?? '#ffffff');
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // storage blocked
    }
    return () => window.clearTimeout(t);
  }, [theme]);

  const setTheme = useCallback((id) => {
    if (ids.includes(id)) setThemeState(id);
    // ids is derived from static data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { theme, setTheme };
}
