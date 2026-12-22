import { useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { HOME_PATH, VERTICALS } from './verticals.js';

/** Warm a vertical's chunk (hover, focus, touchstart, or idle) so the switch is instant. */
export function prefetchVertical(id) {
  VERTICALS.find((v) => v.id === id)?.load().catch(() => {});
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Switch business without a blank frame: the target chunk is loaded first, then the page swaps
 * inside a View Transition where the browser supports it.
 */
export function useSwitchVertical() {
  const navigate = useNavigate();
  return useCallback(
    async (id, from = null) => {
      const v = VERTICALS.find((x) => x.id === id);
      const to = v?.path ?? HOME_PATH;
      try {
        await v?.load();
      } catch {
        // offline or a stale chunk: a full load gets the current build
        window.location.assign(to);
        return;
      }
      const go = () => {
        navigate(to);
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      if (!document.startViewTransition || calm()) go();
      else {
        const html = document.documentElement;
        // the tapped tile is the start of the morph; without one, the current hero is
        if (from) from.setAttribute('data-switch-from', '');
        html.dataset.switching = '';
        const vt = document.startViewTransition(() => { from?.removeAttribute('data-switch-from'); flushSync(go); });
        vt.finished.finally(() => { delete html.dataset.switching; });
      }
    },
    [navigate],
  );
}
