import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { track } from '../../lib/api.js';
import { fill } from '../../lib/format.js';
import { waLink } from '../../lib/whatsapp.js';

/**
 * State shared by the influencer, grocery and solar verticals: theme, view mode, saved items,
 * overlays, category filter. Mirrors MedContext so one CMS schema drives every vertical.
 * Each vertical passes its own data file; nothing here knows about any of them.
 */
const Ctx = createContext(null);

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked
  }
}
export { read };

export function KitProvider({ store, basePath, Mark, children }) {
  const id = store.vertical;
  const location = useLocation();
  const navigate = useNavigate();
  const ids = store.themes.map((t) => t.id);
  const params = new URLSearchParams(location.search);

  const qTheme = params.get('theme');
  const [theme, setThemeState] = useState(() => {
    if (ids.includes(qTheme)) return qTheme;
    const s = read(`retobiz:${id}-theme`, null);
    return ids.includes(s) ? s : store.defaultTheme;
  });
  useEffect(() => {
    if (qTheme && ids.includes(qTheme)) setThemeState(qTheme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qTheme]);
  const setTheme = useCallback(
    (next) => {
      setThemeState(next);
      write(`retobiz:${id}-theme`, next);
      track(`${id}_theme`, { theme: next });
    },
    [id],
  );
  const themeData = store.themes.find((t) => t.id === theme) ?? store.themes[0];

  // page chrome colour (status bar + overscroll) follows the theme and is handed back on exit
  useEffect(() => {
    const html = document.documentElement;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeData.chrome);
    html.style.backgroundColor = themeData.chrome;
    html.style.colorScheme = themeData.tone === 'dark' ? 'dark' : 'light';
    return () => {
      html.style.backgroundColor = '';
      html.style.colorScheme = '';
    };
  }, [themeData]);

  const qMode = params.get('mode');
  const mode = qMode === 'store' || qMode === 'spotlight' ? qMode : store.modeConfig.defaultMode;
  const setMode = useCallback(
    (next, hash = '') => {
      const p = new URLSearchParams(location.search);
      p.set('mode', next);
      navigate({ pathname: basePath, search: `?${p.toString()}`, hash });
      if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [basePath, location.search, navigate],
  );

  const [saved, setSaved] = useState(() => new Set(read(`retobiz:${id}-saved`, [])));
  const toggleSaved = useCallback(
    (key) => {
      setSaved((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        write(`retobiz:${id}-saved`, [...next]);
        return next;
      });
    },
    [id],
  );

  const [overlay, setOverlay] = useState({ name: null, data: null });
  const open = useCallback((name, data = null) => setOverlay({ name, data }), []);
  const close = useCallback(() => setOverlay({ name: null, data: null }), []);

  const [toast, setToast] = useState(null);
  const say = useCallback((text) => setToast({ text, at: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const [category, setCategory] = useState('all');
  const [offersVisible, setOffersVisible] = useState(true);
  const scrollMemo = useRef(new Map());

  const goToSection = useCallback(
    (target) => {
      const el = document.getElementById(target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else setMode('store', `#${target}`);
    },
    [setMode],
  );

  const message = useCallback(
    (key, vars = {}) => fill(store.messageTemplates[key] ?? store.messageTemplates.general, { brandName: store.tenantMeta.brandName, ...vars }),
    [store],
  );

  const value = useMemo(
    () => ({
      store, basePath, Mark, theme, setTheme, themeData, mode, setMode, saved, toggleSaved, overlay, open, close,
      toast, say, category, setCategory, offersVisible, setOffersVisible, goToSection, scrollMemo, message,
      offerPath: (offerId) => `${basePath}/offer/${encodeURIComponent(offerId)}`,
      wa: (key, vars) => waLink(store.tenantMeta.whatsappNumber, message(key, vars)),
    }),
    [store, basePath, Mark, theme, setTheme, themeData, mode, setMode, saved, toggleSaved, overlay, open, close, toast, say, category, offersVisible, goToSection, message],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useKit() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useKit outside KitProvider');
  return c;
}
