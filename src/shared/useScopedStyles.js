import { useInsertionEffect } from 'react';

/**
 * True CSS isolation between verticals.
 *
 * Each vertical imports its stylesheets with Vite's `?inline` suffix (plain text, not auto-injected)
 * and mounts them here. The <style> tags exist only while that vertical is on screen, so no rule can
 * leak into another vertical, in either direction, however often the visitor switches.
 *
 * The arriving vertical also clears whatever the last one left: React 18 skips insertion-effect
 * cleanup for a page that was hidden by Suspense before it was removed, which is how routes leave here.
 */
export function useScopedStyles(vertical, sheets) {
  useInsertionEffect(() => {
    document.head.querySelectorAll('style[data-vertical-css]').forEach((n) => n.remove());
    const nodes = sheets.map((css, i) => {
      const el = document.createElement('style');
      el.dataset.verticalCss = `${vertical}:${i}`;
      el.textContent = css;
      document.head.appendChild(el);
      return el;
    });
    return () => nodes.forEach((n) => n.remove());
    // sheets are module constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical]);
}
