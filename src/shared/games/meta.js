import LOOKS from './looks.json';

/** The four ways to open a gift. Every shop offers all of them; labels and lines can be overridden per shop. */
export const GAME_IDS = ['box', 'wheel', 'slot', 'scratch'];
export const GAME_TEXT = {
  box: { label: 'Lucky Box', line: 'Dabaye rakho, dhakkan khulega', cta: 'Dabaye rakho' },
  wheel: { label: 'Spin Wheel', line: 'Ungli se zor se ghumao', cta: 'Ghumao' },
  slot: { label: 'Jackpot', line: 'Lever kheencho, letters rukne do', cta: 'Lever kheencho' },
  scratch: { label: 'Scratch Card', line: 'Ghiso aur dekho', cta: 'Ghiso' },
};

export const lookOf = (id) => ({ id, ...(LOOKS[id] ?? LOOKS['grand-opening']) });
export const art = (look, part) => `/assets/games/${look}/${part}.webp`;

export const lookVars = (l) => ({
  '--gt-room': l.room, '--gt-floor': l.floor, '--gt-ink': l.ink, '--gt-main': l.main, '--gt-main-ink': l.mainInk,
  '--gt-paper': l.paper, '--gt-paper-ink': l.paperInk, '--gt-sign': l.sign, '--gt-wells': l.wells, '--gt-hub': l.hub,
});

/** Wheel order: the shop's own list, or each prize in turn until there are at least eight slices. */
export function wheelOrder(prizes, order) {
  const own = (order ?? []).map((id) => prizes.find((p) => p.id === id)).filter(Boolean);
  if (own.length >= 6) return own;
  const out = [];
  while (out.length < 8 && prizes.length) out.push(...prizes);
  return out;
}

export const calm = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};
