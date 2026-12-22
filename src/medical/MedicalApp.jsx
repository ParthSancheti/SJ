import { useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import './fonts.js';
import store from '../data/medicalStoreData.json';
import { useScopedStyles } from '../shared/useScopedStyles.js';
import { usePageTitle } from '../shared/usePageTitle.js';
import scratchCss from '../styles/scratch.css?inline';
import baseCss from './base.css?inline';
import medicalCss from './medical.css?inline';
import mobileCss from './mobile.css?inline';
import modernCss from './modern.css?inline';
import gamesCss from '../shared/games/games.css?inline';
import dockCss from '../shared/dock/dock.css?inline';
import '@fontsource-variable/figtree';
import { MedProvider, useMed } from './MedContext.jsx';
import { Footer, Header, MenuSheet, QuickView, SavedDrawer, ShareModal, Tabs } from './chrome.jsx';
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
      <Header />
      <main id="m-main" tabIndex={-1}>
        <Routes>
          <Route path="/medical/offer/:id" element={<OfferPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <Tabs />
      <MenuSheet />
      <SavedDrawer />
      <ShareModal />
      <QuickView />
      <BenefitStudio />
    </div>
  );
}

const SHEETS = [baseCss, scratchCss, medicalCss, mobileCss, modernCss, gamesCss, dockCss];

export default function MedicalApp() {
  useScopedStyles('medical', SHEETS);
  usePageTitle('Aarogya Medical & Wellness, Sinnar: send your parchi on WhatsApp', store.tenantMeta.brandName, store.activeOffers);
  useEffect(() => {
    const html = document.documentElement;
    const prevTheme = html.dataset.theme;
    // jewellery theme rules key off html[data-theme]; park it while on /medical
    delete html.dataset.theme;
    return () => {
      delete html.dataset.medTheme;
      if (prevTheme) html.dataset.theme = prevTheme;
    };
  }, []);
  return (
    <MedProvider>
      <Shell />
    </MedProvider>
  );
}
