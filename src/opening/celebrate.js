import confetti from 'canvas-confetti';

const COLORS = ['#F3DFA9', '#D9B26A', '#B8873B', '#FFF6E2', '#7A1424', '#E8912D'];

function reducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Gold-and-maroon celebration burst from an element (or screen centre). */
export function celebrate(fromEl) {
  if (reducedMotion()) return;
  let origin = { x: 0.5, y: 0.45 };
  if (fromEl?.getBoundingClientRect) {
    const r = fromEl.getBoundingClientRect();
    origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  }
  const base = { colors: COLORS, zIndex: 2147483000, disableForReducedMotion: true, ticks: 260 };
  confetti({ ...base, particleCount: 90, spread: 78, startVelocity: 46, origin, scalar: 1.05 });
  confetti({ ...base, particleCount: 40, spread: 120, startVelocity: 28, origin, shapes: ['circle'], scalar: 0.8 });
  setTimeout(() => {
    confetti({ ...base, particleCount: 45, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, startVelocity: 55 });
    confetti({ ...base, particleCount: 45, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, startVelocity: 55 });
  }, 260);
  setTimeout(() => {
    confetti({ ...base, particleCount: 30, spread: 160, startVelocity: 18, gravity: 0.6, origin: { x: origin.x, y: Math.max(0.1, origin.y - 0.2) }, shapes: ['star'], scalar: 1.2, colors: ['#F3DFA9', '#FFF6E2', '#D9B26A'] });
  }, 520);
}
