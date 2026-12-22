import { useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useScopedStyles } from '../useScopedStyles.js';
import { usePageTitle } from '../usePageTitle.js';
import { KitProvider, useKit } from './context.jsx';
import { MenuSheet, ShareModal, Toast } from './ui.jsx';
import scratchCss from '../../styles/scratch.css?inline';
import kitCss from './kit.css?inline';
import gamesCss from '../games/games.css?inline';
import dockCss from '../dock/dock.css?inline';

function Page({ children }) {
  const { mode, scrollMemo } = useKit();
  const location = useLocation();
  const navType = useNavigationType();
  // back from an offer page lands where the visitor left the list
  useLayoutEffect(() => {
    if (navType !== 'POP' || !scrollMemo.current.has('list')) return;
    const y = scrollMemo.current.get('list');
    scrollMemo.current.delete('list');
    window.scrollTo({ top: y, behavior: 'instant' });
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
  }, [navType, scrollMemo]);
  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [location.hash, mode]);
  return children;
}

function Frame({ top, spotlight, full, offer, bottom }) {
  const { store, basePath, theme, mode } = useKit();
  return (
    <div className={`k-app v-${store.vertical}`} data-theme-id={theme}>
      <a href="#k-main" className="k-skip">Skip to content</a>
      {top}
      <main id="k-main" tabIndex={-1}>
        <Routes>
          <Route path={`${basePath}/offer/:id`} element={offer} />
          <Route path="*" element={<Page>{mode === 'spotlight' ? spotlight : full}</Page>} />
        </Routes>
      </main>
      {bottom}
      <MenuSheet />
      <ShareModal />
      <Toast />
    </div>
  );
}

/** Same page skeleton as Jewellery and Medical; the vertical supplies sections, skin and data. */
export default function VerticalShell({ store, basePath, Mark, css, wrap: Wrap = ({ children }) => children, ...slots }) {
  useScopedStyles(store.vertical, [scratchCss, kitCss, gamesCss, dockCss, css]);
  usePageTitle(store.tenantMeta.pageTitle, store.tenantMeta.brandName, store.activeOffers);
  return (
    <KitProvider store={store} basePath={basePath} Mark={Mark}>
      <Wrap><Frame {...slots} /></Wrap>
    </KitProvider>
  );
}
