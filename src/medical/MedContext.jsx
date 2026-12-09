import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import store from '../data/medicalStoreData.json';
import { track } from '../lib/api.js';

const Ctx = createContext(null);
const THEME_KEY = 'retobiz:med-theme';
const SAVED_KEY = 'retobiz:med-saved';
const SOUND_KEY = 'retobiz:med-sound';

const THEME_COLOR = {
  clinic: '#F7F5F0',
  hospital: '#F6F8FB',
  family: '#F6F3EA',
  sand: '#FBF6EE',
  night: '#0C1514',
  special: '#064E4A',
};

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked
  }
}

export function MedProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const ids = store.themes.map((t) => t.id);
  const params = new URLSearchParams(location.search);

  const [theme, setThemeState] = useState(() => {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (ids.includes(q)) return q;
    const s = read(THEME_KEY, null);
    return ids.includes(s) ? s : store.defaultTheme;
  });
  const qTheme = params.get('theme');
  useEffect(() => {
    if (qTheme && ids.includes(qTheme)) setThemeState(qTheme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qTheme]);

  const setTheme = useCallback((id) => {
    setThemeState(id);
    write(THEME_KEY, id);
    track('med_theme', { theme: id });
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.medTheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme] ?? '#ffffff');
  }, [theme]);

  const qMode = params.get('mode');
  const mode = qMode === 'store' || qMode === 'spotlight' ? qMode : store.modeConfig.defaultMode;
  const setMode = useCallback(
    (next, hash = '') => {
      const p = new URLSearchParams(location.search);
      p.set('mode', next);
      navigate({ pathname: '/medical', search: `?${p.toString()}`, hash });
      if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [location.search, navigate],
  );

  const [saved, setSaved] = useState(() => new Set(read(SAVED_KEY, [])));
  const toggleSaved = useCallback((id) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      write(SAVED_KEY, [...next]);
      return next;
    });
  }, []);

  const [sound, setSoundState] = useState(() => read(SOUND_KEY, false));
  const setSound = useCallback((v) => {
    setSoundState(Boolean(v));
    write(SOUND_KEY, Boolean(v));
  }, []);

  const [overlay, setOverlay] = useState({ name: null, data: null });
  const open = useCallback((name, data = null) => setOverlay({ name, data }), []);
  const close = useCallback(() => setOverlay({ name: null, data: null }), []);

  const [category, setCategory] = useState('all');
  const [offersVisible, setOffersVisible] = useState(true);

  const scrollMemo = useRef(new Map());

  const goToSection = useCallback(
    (id) => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      setMode('store', `#${id}`);
    },
    [setMode],
  );

  const value = useMemo(
    () => ({
      store,
      theme,
      setTheme,
      themeData: store.themes.find((t) => t.id === theme) ?? store.themes[0],
      mode,
      setMode,
      saved,
      toggleSaved,
      sound,
      setSound,
      overlay,
      open,
      close,
      category,
      setCategory,
      offersVisible,
      setOffersVisible,
      goToSection,
      scrollMemo,
    }),
    [theme, setTheme, mode, setMode, saved, toggleSaved, sound, setSound, overlay, open, close, category, offersVisible, goToSection],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMed() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMed outside MedProvider');
  return c;
}
