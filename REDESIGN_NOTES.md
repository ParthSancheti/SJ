# Grand Opening redesign — what changed (8 Dec 2026)

## Grand Opening theme (rebuilt from scratch)
- New palette: ivory silk, oxblood velvet, champagne gold, marigold accent. Bodoni Moda (headlines) + Manrope (UI).
- The 3D ring-box hero, its 60-frame sequence and videos are removed. New hero: a woman cutting the opening ribbon (generated in ChatGPT), countdown chip, and a "gift ticket" telling the visitor in the first second that a gift is waiting.
- Page order: Hero + gift ticket → Gift band (3 games) → Opening offers → Signature diamonds → Grand Lucky Draw prize → Bharosa (IGI/BIS) → Showroom band → Visit.
- Sticky gift dock follows the visitor after the hero; shows their code once unlocked.
- Invite preview (3-dot menu → Invite preview) swaps the gift for WhatsApp RSVP.

## Gift Studio (src/opening/)
- `LuckyBox3D.jsx` — real three.js velvet box with gold satin ribbon and bow. 3 taps: each shake is stronger, the last pops the lid with a light beam and gold sparks. Drag to rotate. Photo fallback if WebGL is missing. Loads lazily (three.js is not in the main bundle).
- `SpinWheel.jsx` — canvas wheel with pegs + spring flapper: every peg gives a "cut" tick (pitch follows speed) and a phone vibration as it slows; chasing rim bulbs; winning segment glows.
- `ScratchCard.jsx` — brushed 24K foil, gold dust under the finger, scratch sound, progress bar, auto-clear at 48%, one-tap alternative.
- `GiftStudio.jsx` — one modal for all three games → reward card (code, copy, WhatsApp save, draw entry, directions) with brass fanfare and confetti.
- Sound: `src/lib/sfx.js` (Web Audio, no files). Mute button in the modal, remembered.

## Backend hooks (easy to link)
- Prize list + odds: `storeData.json → openingRewards` (edit text, weights, wheel order; no code change).
- `src/lib/api.js` + `.env.example`: set `VITE_REWARD_ENDPOINT` and the server decides the prize and issues the code. Without it, the browser picks locally and makes a preview code.
- One gift per device (localStorage). Real one-per-phone limits need the server.
- Events (`gift_view`, `game_start`, `reward_reveal`, `reward_whatsapp`, `draw_form_open`, `directions_click`) go to `window.dataLayer` and optionally `VITE_EVENTS_ENDPOINT`.
- New WhatsApp template `giftClaim` sends the code to the store.

## Normal showroom + other themes
- All fonts self-hosted (@fontsource). Before this, Google Fonts loaded late on theme switch, so headings flashed in the system font.
- Small headings (card names, trust items) in the sans face, because a hairline serif is unreadable at 14px on a phone.
- Heera (black) editorial: the pink/lilac girl is replaced with a black-saree diamond portrait.
- Gulabi, Darbar and Chandi each get their own editorial photo. Before, they reused another theme's hero.
- Grand Opening normal view uses the new hero and gift band.

## Before launch
- Confirm every prize in `openingRewards` with the store (chandi coin is marked placeholder) and set `opensAt`.
- Connect `VITE_REWARD_ENDPOINT` so codes are real and limited per phone; staff verify at the counter.
- Replace the placeholders that `npm run validate` lists (WhatsApp number, phone, share URL, reviews).
- The images are AI-generated stand-ins. Swap in real showroom photos after 10 Dec.
