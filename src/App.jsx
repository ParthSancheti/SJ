import { Suspense, lazy, useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { useReducedMotion } from './hooks/useReducedMotion.js';
import Header, { AnnouncementBar } from './components/chrome/Header.jsx';
import Footer from './components/chrome/Footer.jsx';
import QuickView from './components/modals/QuickView.jsx';
import ShortlistDrawer from './components/modals/ShortlistDrawer.jsx';
import LuckyBoxModal from './components/modals/LuckyBoxModal.jsx';
import GiftStudio from './opening/GiftStudio.jsx';
import GiftDock from './opening/GiftDock.jsx';
import OpeningPage, { GiftBand, OpeningHero } from './opening/OpeningPage.jsx';
import ShareQRModal from './components/modals/ShareQRModal.jsx';
import Hero from './sections/Hero.jsx';
import Offers from './sections/Offers.jsx';
import Browse from './sections/Browse.jsx';
import Collection from './sections/Collection.jsx';
import Editorial from './sections/Editorial.jsx';
import Bharosa from './sections/Bharosa.jsx';
import LuckyDraw from './sections/LuckyDraw.jsx';
import { Story, Visit } from './sections/StoryVisit.jsx';
import Spotlight from './sections/Spotlight.jsx';
import OfferDetail from './sections/OfferDetail.jsx';
import './styles/special-edition.css';
import './styles/draw-theater.css';
import './styles/opening.css';

const PAGE_EASE = [0.22, 1, 0.36, 1];

function usePageMotion(reduced) {
  if (reduced) {
    return {
      initial: { x: 0, opacity: 1 },
      animate: { x: 0, opacity: 1, transition: { duration: 0 }, transitionEnd: { transform: 'none' } },
      exit: { x: 0, opacity: 1, transition: { duration: 0 } },
    };
  }
  return {
    initial: { x: 28, opacity: 0 },
    animate: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.26, ease: PAGE_EASE },
    },
    exit: {
      x: -18,
      opacity: 0,
      transition: { duration: 0.18, ease: PAGE_EASE },
    },
  };
}

function StoreProfile() {
  const {
    theme,
    mode,
    stage,
    setMode,
    focusTargetRef,
    consumeOfferOrigin,
    setFilter,
  } = useApp();
  const location = useLocation();
  const navType = useNavigationType();

  // Restore originating scrollY, filter and trigger focus on POP return from OfferDetail
  useLayoutEffect(() => {
    if (navType !== 'POP') return;
    const saved = consumeOfferOrigin(location.key);
    if (!saved) return;
    if (saved.filter) setFilter(saved.filter);
    const targetY = saved.scrollY ?? 0;
    window.scrollTo({ top: targetY, behavior: 'auto' });
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
      if (saved.triggerId) {
        const el = document.querySelector(`[data-offer-trigger="${saved.triggerId}"]`);
        el?.focus?.({ preventScroll: true });
      }
    });
  }, [navType, location.key, consumeOfferOrigin, setFilter]);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el && mode === 'spotlight') {
      setMode('details', { hash: location.hash, replace: true });
      return;
    }
    if (el) {
      requestAnimationFrame(() => {
        el.scrollIntoView({ block: 'start' });
        if (focusTargetRef.current === id) {
          focusTargetRef.current = null;
          el.focus({ preventScroll: true });
        }
      });
    }
  }, [location.pathname, location.hash, mode, setMode, focusTargetRef]);

  if (mode === 'spotlight') {
    if (theme === 'grand-opening') return <OpeningPage key={stage} />;
    return <Spotlight hero={<Hero />} />;
  }

  return (
    <>
      {theme === 'grand-opening' ? <OpeningHero /> : <Hero />}
      <Offers />
      <Browse />
      <Collection />
      <Editorial />
      <Bharosa />
      {theme === 'grand-opening' ? <GiftBand /> : <LuckyDraw />}
      <Story />
      <Visit />
    </>
  );
}

function Shell() {
  const { ui } = useApp();
  const location = useLocation();
  const reduced = useReducedMotion();
  const motionProps = usePageMotion(reduced);

  const isOfferRoute = location.pathname.includes('/offer/');
  const routeKey = isOfferRoute ? location.pathname : 'store-profile';

  return (
    <>
      <a href="#main" className="skip-link">
        {ui.a11y.skip}
      </a>
      <AnnouncementBar />
      <Header />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.main id="main" tabIndex={-1} key={routeKey} {...motionProps}>
          <Routes location={location}>
            <Route path="/" element={<StoreProfile />} />
            <Route path="/S002" element={<StoreProfile />} />
            <Route path="/offer/:id" element={<OfferDetail />} />
            <Route path="/S002/offer/:id" element={<OfferDetail />} />
            <Route path="*" element={<StoreProfile />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
    </>
  );
}

// Medical vertical lives in its own lazy chunk: no jewellery code or CSS changes for it.
const MedicalApp = lazy(() => import('./medical/MedicalApp.jsx'));

export default function App() {
  const location = useLocation();
  const isMedical = location.pathname === '/medical' || location.pathname.startsWith('/medical/');
  useEffect(() => {
    if (!isMedical) document.documentElement.dataset.vertical = 'jewellery';
  }, [isMedical]);
  if (isMedical) {
    return (
      <Suspense fallback={<div className="vertical-loading" aria-busy="true" />}>
        <MedicalApp />
      </Suspense>
    );
  }
  return <JewelleryApp />;
}

function JewelleryApp() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <LayoutGroup>
          <Shell />
          <QuickView />
          <ShortlistDrawer />
          <LuckyBoxModal />
          <GiftStudio />
          <GiftDock />
          <ShareQRModal />
        </LayoutGroup>
      </AppProvider>
    </MotionConfig>
  );
}
