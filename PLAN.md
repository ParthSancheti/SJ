# S002 · Grand Opening implementation plan

## Goal and baseline

For the 6–8 PM stakeholder demo, a WhatsApp visitor should scrub open a jewellery box, discover four pieces and enquire about one. Navtej should be able to switch the same store into its opening campaign and inspect a pending-verification receipt. Retobiz's public profile is the sample for management, investors and future retailers. Ankit and Navtej will map the same content to one Admin and CMS for jewellery, then Solar and Local Retail.

React 18, Vite 5, JSX and PostCSS power this repository. src/App.jsx currently composes one hash-linked page and four overlays. AppContext imports storeData.json. useTheme resolves query, saved preference and fallback. useShortlist persists products by store. lib/whatsapp.js fills enquiry templates. The 1f62604 dual-gold tokens and overflow fixes belong to the five classics. The fixture has three existing offers, seven collections and 15 SKUs. The optional Shaadi video is missing; contacts, hours, socials, brand story and reviews still include placeholders.

## Contract and routing

Version 2.1.0 extends storeData.json directly. Keep every v2 root key, SKU, theme ID, offer ID and legacy call signature. Append one complete grand-opening theme record. Existing defaultTheme stays shaadi; optional specialEdition.previewTheme supplies the new first-view default when present. Optional modeConfig, reels, serviceReach, newsletter, drawTemplates and activeOffers[].detail supply the new experience. Components read absent extensions defensively. The exact copyable JSON and application points are in [Phase 1](handoff/02_PHASE_1_DATA_ROUTING_AND_THEME_BASE.md).

Both layouts share one mode controller, offers selector, catalogue, product hearts and enquiry helper. Spotlight contains the hero, proof spread, four signature products, full-collection action, reels and showroom invite. Full Details exposes the complete showroom. BrowserRouter handles /, /S002, /offer/:id and /S002/offer/:id. Keep the existing store-level OG tags. Use simple rupee amounts, one demo entry payload and a locked receipt. Share uses QR, copy, native share and an optional ready-made invite file. The demo has no live intake, OTP or database wiring.

## Four passes

1. Extend the fixture and contract, register the theme and working routes, unify WhatsApp and verify legacy data and links. [Data and routing](handoff/02_PHASE_1_DATA_ROUTING_AND_THEME_BASE.md)
2. Deliver the actual sequence scrubber, motion fallback, shared controls, craft spread, four pieces, reels and showroom invite. [Spotlight](handoff/03_PHASE_2_TOGGLE_HERO_AND_SPOTLIGHT.md)
3. Finish native detail pages, tactile games, locked mock claim, full showroom and sharing. [Offers and opening](handoff/04_PHASE_3_OFFERS_DETAIL_AND_GAMIFICATION.md)
4. Rehearse on 390×844, 1440×900 and 2560×1440, compare all classic themes, measure motion and fix rendered defects. [Polish](handoff/05_PHASE_4_VISUAL_CRITIQUE_AND_POLISH.md)

Use mocks until 10 Dec, then replace copy and media with approved assets. Launch the digital invite on 12–13 Dec and lead with quality and craft for 10–15 days. Switch the campaign stage on 30 Dec. Confirm invoice series, exact draw close within 4–5 months, contacts and permissions before publication. Live verification remains a later backend integration.
