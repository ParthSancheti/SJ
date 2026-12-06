/**
 * Subtle tactile feedback via Web Vibration API on supported mobile browsers.
 * Respects prefers-reduced-motion and fails silently on desktop/unsupported devices.
 */
export function haptic(kind = 'light') {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const pattern = {
    light: 8,
    medium: [10, 22, 12],
    success: [12, 28, 16],
  }[kind] ?? 8;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore when blocked by browser autoplay/gesture rules
  }
}
