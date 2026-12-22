import { Suspense, lazy, useLayoutEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { VERTICALS, legacyJewelleryTarget, verticalFor } from './shared/verticals.js';
import Home from './home/Home.jsx';

/**
 * Router for the whole site: `/` is Home, everything else belongs to exactly one vertical.
 * Every vertical is its own lazy chunk with its own context, data file and mounted stylesheet.
 */
const APPS = Object.fromEntries(VERTICALS.map((v) => [v.id, lazy(v.load)]));

export default function App() {
  const location = useLocation();
  const vertical = verticalFor(location.pathname);
  const id = vertical?.id ?? 'home';

  useLayoutEffect(() => {
    document.documentElement.dataset.vertical = id;
  }, [id]);

  const legacy = legacyJewelleryTarget(location);
  if (legacy) return <Navigate to={legacy} replace />;
  if (!vertical) return <Home />;

  const VerticalApp = APPS[vertical.id];
  return (
    <Suspense fallback={<div aria-busy="true" style={{ minHeight: '100vh' }} />}>
      <VerticalApp />
    </Suspense>
  );
}
