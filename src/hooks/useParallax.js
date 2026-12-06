import { useEffect } from 'react';
import { useReducedMotion } from './useReducedMotion.js';

/**
 * Writes --px / --py (pointer or phone tilt, -1..1) and --sy (scroll progress
 * through the element, -1..1) onto the element. Floating pieces read these with
 * their own depth, so nearer pieces move further. rAF-throttled, passive listeners.
 */
export function useParallax(ref) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return undefined;
    let frame = 0;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let sy = 0;

    const write = () => {
      frame = 0;
      // ease towards the target so pointer jumps feel weighty
      px += (tx - px) * 0.18;
      py += (ty - py) * 0.18;
      el.style.setProperty('--px', px.toFixed(3));
      el.style.setProperty('--py', py.toFixed(3));
      el.style.setProperty('--sy', sy.toFixed(3));
      if (Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) frame = requestAnimationFrame(write);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(write);
    };

    const onPointer = (e) => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    const onTilt = (e) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      kick();
    };
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      sy = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / vh));
      kick();
    };

    el.addEventListener('pointermove', onPointer, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onPointer);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('deviceorientation', onTilt);
      window.removeEventListener('scroll', onScroll);
    };
  }, [ref, reduced]);
}
