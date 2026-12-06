import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import store from '../data/storeData.json';
import { useTheme } from '../hooks/useTheme.js';
import { useShortlist } from '../hooks/useShortlist.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { theme, setTheme } = useTheme(store.themes, store.defaultTheme);
  const themeData = store.themes.find((t) => t.id === theme) ?? store.themes[0];
  const validSkus = useMemo(() => new Set(store.catalogue.map((p) => p.sku)), []);
  const shortlist = useShortlist(store.tenantMeta.storeCode, validSkus);

  const [overlay, setOverlay] = useState({ name: null, sku: null });
  const [filter, setFilterState] = useState({ category: 'all', occasion: 'all' });

  const close = useCallback(() => setOverlay({ name: null, sku: null }), []);
  const openQuickView = useCallback((sku) => setOverlay({ name: 'quickView', sku }), []);
  const openShortlist = useCallback(() => setOverlay({ name: 'shortlist', sku: null }), []);
  const openLuckyBox = useCallback(() => setOverlay({ name: 'luckyBox', sku: null }), []);
  const openShare = useCallback(() => setOverlay({ name: 'share', sku: null }), []);

  const setFilter = useCallback((next) => setFilterState({ category: 'all', occasion: 'all', ...next }), []);

  const browseTo = useCallback(
    (next) => {
      setFilter(next);
      requestAnimationFrame(() => document.getElementById('collection')?.scrollIntoView({ block: 'start' }));
    },
    [setFilter],
  );

  // ?sku= deep link (used in WhatsApp messages) opens that piece
  useEffect(() => {
    const sku = new URLSearchParams(window.location.search).get('sku');
    if (sku && validSkus.has(sku)) setOverlay({ name: 'quickView', sku });
  }, [validSkus]);

  /** Cut-out image by SKU or floating id. */
  const cutout = useCallback(
    (id) => store.catalogue.find((p) => p.sku === id)?.image ?? store.floatingImages[id] ?? null,
    [],
  );

  const value = useMemo(
    () => ({
      store,
      ui: store.uiCopy,
      theme,
      themeData,
      setTheme,
      shortlist,
      overlay,
      close,
      openQuickView,
      openShortlist,
      openLuckyBox,
      openShare,
      filter,
      setFilter,
      browseTo,
      cutout,
    }),
    [theme, themeData, setTheme, shortlist, overlay, close, openQuickView, openShortlist, openLuckyBox, openShare, filter, setFilter, browseTo, cutout],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
