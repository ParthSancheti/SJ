import { useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import './fonts.js';
import './medical.css';
import { MedProvider, useMed } from './MedContext.jsx';
import { AnnouncementBar, Footer, Header, MenuSheet, ModeDock, QuickView, SavedDrawer, ShareModal, StickyBar } from './chrome.jsx';
import { Catalogue, Categories, CareTips, Editorial, FullStoreBand, Hero, Offers, QuickActions, Reels, Story, Trust, Visit } from './sections.jsx';
import { BenefitStudio, BenefitsSection } from './benefits/Benefits.jsx';
import OfferPage from './OfferPage.jsx';

/**
 * Medical vertical (/medical). Same CMS section set as jewellery:
 * Header · Hero · Quick actions · Offers (+ /offer/:id) · Categories · Catalogue · Care tips ·
 * Trust · Benefits (3 games) · Story & reviews · Visit · QR share · Footer.
 */
function Home() {
  const { mode, scrollMemo } = useMed();
  const location = useLocation();
  const navType = useNavigationType();

  useLayoutEffect(() => {
    if (navType !== 'POP') return;
    const memo = scrollMemo.current.get('list');
    if (!memo) return;
    scrollMemo.current.delete('list');
    window.scrollTo({ top: memo.y, behavior: 'instant' });
    requestAnimationFrame(() => window.scrollTo({ top: memo.y, behavior: 'instant' }));
  }, [navType, scrollMemo]);

  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [location.hash, mode]);

  if (mode === 'spotlight') {
    return (
      <>
        <Hero />
        <QuickActions />
        <Offers />
        <Categories />
        <BenefitsSection />
        <Reels />
        <Editorial />
        <Trust />
        <Visit />
        <FullStoreBand />
      </>
    );
  }
  return (
    <>
      <Hero />
      <QuickActions />
      <Offers />
      <Categories />
      <Catalogue />
      <Editorial />
      <Reels />
      <CareTips />
      <Trust />
      <BenefitsSection />
      <Story />
      <Visit />
    </>
  );
}

function Shell() {
  const { theme } = useMed();
  return (
    <div className="m-app" data-med-theme={theme}>
      <a href="#m-main" className="m-skip">Skip to content</a>
      <AnnouncementBar />
      <Header />
      <ModeDock />
      <main id="m-main" tabIndex={-1}>
        <Routes>
          <Route path="/medical/offer/:id" element={<OfferPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <StickyBar />
      <MenuSheet />
      <SavedDrawer />
      <ShareModal />
      <QuickView />
      <BenefitStudio />
    </div>
  );
}

export default function MedicalApp() {
  useEffect(() => {
    const html = document.documentElement;
    const prevTitle = document.title;
    const prevTheme = html.dataset.theme;
    html.dataset.vertical = 'medical';
    // jewellery theme rules key off html[data-theme]; park it while on /medical
    delete html.dataset.theme;
    document.title = 'Aarogya Medical & Wellness, Sinnar · Parchi on WhatsApp';
    return () => {
      html.dataset.vertical = 'jewellery';
      delete html.dataset.medTheme;
      if (prevTheme) html.dataset.theme = prevTheme;
      document.title = prevTitle;
    };
  }, []);
  return (
    <MedProvider>
      <Shell />
    </MedProvider>
  );
}
