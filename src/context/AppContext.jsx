import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import store from '../data/storeData.json';
import { useTheme } from '../hooks/useTheme.js';
import { useShortlist } from '../hooks/useShortlist.js';
import { useOfferLikes } from '../hooks/useOfferLikes.js';
import { readSessionReceipt } from '../lib/luckyBox.js';
import { resolveStage, visibleOffers } from '../lib/offers.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const { theme, setTheme } = useTheme(store.themes, store.specialEdition?.previewTheme ?? store.defaultTheme);
  const themeData = store.themes.find((t) => t.id === theme) ?? store.themes[0];
  const validSkus = useMemo(() => new Set(store.catalogue.map((p) => p.sku)), []);
  const shortlist = useShortlist(store.tenantMeta.storeCode, validSkus);

  const [overlay, setOverlay] = useState({ name: null, sku: null });
  const [filter, setFilterState] = useState({ category: 'all', type: 'all', occasion: 'all' });
  const [offersVisible, setOffersVisibleState] = useState(() => store.modeConfig?.offersVisible ?? true);
  const [drawTemplate, setDrawTemplateState] = useState(() => {
    const allowed = store.drawTemplates?.options ?? ['box', 'wheel', 'scratch'];
    const urlDraw = new URLSearchParams(location.search).get('draw');
    if (allowed.includes(urlDraw)) return urlDraw;
    try {
      const saved = sessionStorage.getItem(`retobiz:draw-template:${store.tenantMeta.storeCode}`);
      if (allowed.includes(saved)) return saved;
    } catch {
      // ignore
    }
    return store.drawTemplates?.selected ?? 'box';
  });
  const [drawReceipt, setDrawReceipt] = useState(() => readSessionReceipt(store.tenantMeta.storeCode));
  const [activeOfferLayoutId, setActiveOfferLayoutId] = useState(null);

  const focusTargetRef = useRef(null);
  const originMapRef = useRef(new Map());

  const configuredDefaultMode =
    store.modeConfig?.defaultMode === 'spotlight' || store.modeConfig?.defaultMode === 'details'
      ? store.modeConfig.defaultMode
      : 'details';

  const queryMode = new URLSearchParams(location.search).get('mode');
  const mode =
    queryMode === 'spotlight' || queryMode === 'details' ? queryMode : configuredDefaultMode;

  const stageParam = new URLSearchParams(location.search).get('stage');
  const stage = resolveStage(store, ['opening', 'invite'].includes(stageParam) ? stageParam : null);
  const isInviteStage = Boolean(store.modeConfig && mode === 'spotlight' && stage === 'invite');
  const allowOffersControl = store.modeConfig?.offersVisible !== false;
  const allowStagePreview = Boolean(store.modeConfig?.stakeholderPreview);

  const setDrawTemplate = useCallback((next) => {
    const allowed = store.drawTemplates?.options ?? ['box', 'wheel', 'scratch'];
    if (allowed.includes(next)) {
      setDrawTemplateState(next);
      try {
        sessionStorage.setItem(`retobiz:draw-template:${store.tenantMeta.storeCode}`, next);
      } catch {
        // ignore
      }
    }
  }, []);

  const setMode = useCallback(
    (nextMode, options = {}) => {
      if (nextMode !== 'spotlight' && nextMode !== 'details') return;
      const params = new URLSearchParams(location.search);
      params.set('mode', nextMode);
      const search = `?${params.toString()}`;
      const hash = options.hash ?? '';
      if (options.focusId) {
        focusTargetRef.current = options.focusId;
      }
      navigate(
        { pathname: location.pathname, search, hash },
        { replace: Boolean(options.replace), state: options.state },
      );
      if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [location.pathname, location.search, navigate],
  );

  const setStage = useCallback((next) => {
    if (!store.modeConfig?.stakeholderPreview) return;
    if (next !== 'invite' && next !== 'opening') return;
    const params = new URLSearchParams(location.search);
    params.set('stage', next);
    params.set('mode', 'spotlight');
    navigate({ pathname: location.pathname, search: params.toString() });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.search, navigate]);

  const setOffersVisible = useCallback((next) => {
    if (store.modeConfig?.offersVisible === false) return;
    setOffersVisibleState(Boolean(next));
  }, []);

  const offers = useMemo(
    () => visibleOffers(store, stage, offersVisible, mode === 'details'),
    [stage, offersVisible, mode],
  );

  const validOfferIds = useMemo(() => new Set(offers.map((o) => o.id)), [offers]);
  const offerLikes = useOfferLikes(store.tenantMeta.storeCode, validOfferIds);

  const captureOfferOrigin = useCallback(
    ({ offerId, originKey, triggerId }) => {
      const entry = {
        historyKey: location.key,
        href: `${location.pathname}${location.search}${location.hash}`,
        mode,
        filter: { ...filter },
        scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
        offerId,
        originKey,
        triggerId,
      };
      setActiveOfferLayoutId(`offer-media-${originKey}-${offerId}`);
      originMapRef.current.set(location.key, entry);
      return {
        from: entry.href,
        originPath: location.pathname,
        originKey,
        triggerId,
        offerId,
        mode,
        filter: { ...filter },
        scrollY: entry.scrollY,
      };
    },
    [location.key, location.pathname, location.search, location.hash, mode, filter],
  );

  const consumeOfferOrigin = useCallback((key) => {
    const entry = originMapRef.current.get(key) ?? null;
    if (entry) originMapRef.current.delete(key);
    return entry;
  }, []);

  const close = useCallback(() => setOverlay({ name: null, sku: null }), []);
  const openQuickView = useCallback((sku) => setOverlay({ name: 'quickView', sku }), []);
  const openShortlist = useCallback(() => setOverlay({ name: 'shortlist', sku: null }), []);
  const openLuckyBox = useCallback(() => setOverlay({ name: 'luckyBox', sku: null }), []);
  const openDrawTheater = useCallback(
    (template) => setOverlay({ name: 'drawTheater', sku: template || drawTemplate }),
    [drawTemplate],
  );
  const openShare = useCallback(() => setOverlay({ name: 'share', sku: null }), []);

  const setFilter = useCallback(
    (next) => setFilterState({ category: 'all', type: 'all', occasion: 'all', ...next }),
    [],
  );

  const navigateToSection = useCallback(
    (targetId, options = {}) => {
      if (!targetId) return;
      const existing = document.getElementById(targetId);
      if (existing) {
        existing.scrollIntoView({ block: 'start' });
        if (options.focus) existing.focus({ preventScroll: true });
        return;
      }
      if (mode === 'spotlight') {
        setMode('details', {
          hash: `#${targetId}`,
          focusId: options.focus ? targetId : null,
        });
      }
    },
    [mode, setMode],
  );

  const goToFullCollection = useCallback(() => {
    setFilter({ category: 'all', type: 'all', occasion: 'all' });
    setMode('details', { hash: '#collection', focusId: 'collection' });
  }, [setFilter, setMode]);

  const browseTo = useCallback(
    (next) => {
      setFilter(next);
      requestAnimationFrame(() => navigateToSection('collection'));
    },
    [setFilter, navigateToSection],
  );

  // ?sku= deep link (used in WhatsApp messages) opens that piece
  useEffect(() => {
    const sku = new URLSearchParams(location.search).get('sku');
    if (sku && validSkus.has(sku)) setOverlay({ name: 'quickView', sku });
  }, [location.search, validSkus]);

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
      mode,
      setMode,
      stage,
      setStage,
      isInviteStage,
      offersVisible,
      setOffersVisible,
      allowOffersControl,
      allowStagePreview,
      offers,
      offerLikes,
      drawTemplate,
      setDrawTemplate,
      drawReceipt,
      setDrawReceipt,
      activeOfferLayoutId,
      setActiveOfferLayoutId,
      captureOfferOrigin,
      consumeOfferOrigin,
      shortlist,
      overlay,
      close,
      openQuickView,
      openShortlist,
      openLuckyBox,
      openDrawTheater,
      openShare,
      filter,
      setFilter,
      browseTo,
      navigateToSection,
      goToFullCollection,
      focusTargetRef,
      cutout,
    }),
    [
      theme,
      themeData,
      setTheme,
      mode,
      setMode,
      stage,
      setStage,
      isInviteStage,
      offersVisible,
      setOffersVisible,
      allowOffersControl,
      allowStagePreview,
      offers,
      offerLikes,
      drawTemplate,
      setDrawTemplate,
      drawReceipt,
      activeOfferLayoutId,
      captureOfferOrigin,
      consumeOfferOrigin,
      shortlist,
      overlay,
      close,
      openQuickView,
      openShortlist,
      openLuckyBox,
      openDrawTheater,
      openShare,
      filter,
      setFilter,
      browseTo,
      navigateToSection,
      goToFullCollection,
      cutout,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
