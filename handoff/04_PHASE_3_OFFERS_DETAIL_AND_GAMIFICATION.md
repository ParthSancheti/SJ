# Phase 3 · opening campaign and full showroom

## Offers

1. `src/sections/Offers.jsx`: export HeroOffer, EditorialOffer and OfferStrip. Props `{offer, to, originKey}` for the first two, `{offers, makeLink}` for the strip. Render normal Router Links as the whole clickable visual; buttons for heart/share are siblings. Reuse the same visibleOffers selector for every placement. Read optional detail.placement, then legacy size. One hero, one editorial feature, remaining items in a horizontal/bento strip in sortOrder. In classic keep existing .offer and .offers-grid classes. Route each teaser, including the lucky draw; its game starts from detail.
2. Install `framer-motion@11` for React 18 in package.json/lock. `src/sections/OfferDetail.jsx` and `src/App.jsx`: use AnimatePresence and a keyed motion.main with 28px → 0 x / opacity over 260ms, exit 180ms. Share a layoutId for the clicked offer image when available; distinct IDs for repeated placements. Reduced motion changes page instantly. Render sticky top Back and Share, gallery with alt text, title, hook, paragraphs, eligibility, validity and terms, Pasand and sticky bottom “WhatsApp par Enquire Karein” above safe-area-inset-bottom. Pad last content beyond the fixed CTA.
3. Before link navigation, capture originating history key, href, mode, filter and scrollY plus clicked ID in route state / mounted AppProvider. On POP restore the origin after reserved image sizes and filters are ready, focus the trigger with preventScroll. Direct arrival Back uses the same profile prefix and ?mode=details#offers. Explicit hidden/expired/unknown state includes a profile link. Offer Share uses navigator.share or copies canonical tenantMeta.shareUrl + /offer/ + encoded id. Strip preview queries. Probe native swipe-back and reload.
4. Add a separate scoped offer-like store using the pattern in `src/hooks/useShortlist.js` and `retobiz:offer-likes:S002`. Keep old product storage untouched. `src/components/modals/ShortlistDrawer.jsx` displays saved offers as routed links, filters unavailable offers and closes on navigation. For a combined header count edit `src/components/chrome/Header.jsx`. Product “send list” continues to send saved products; offer enquiries come from their detail CTA.

## Three tactile reveals → one claim

NEW `src/sections/DrawExperience.jsx`. Props `{config, selected, onSelect, onClaim, preview}`. Render a labelled three-option switcher in stakeholder preview only; published view reads drawTemplates.selected. Template selection resets local reveal animation only. `src/sections/LuckyDraw.jsx` delegates here in opening stage. Reuse the same component in the luckyDraw detail page. Each visual reveals the grand gift invitation; a persistent keyboard button “Draw details dekhein” bypasses motion.

| Template | Interaction specification |
|---|---|
| VelvetBox | CSS perspective 900px, independent velvet base/lid with rear hinge origin. Tap or Space rocks ±6° for 300ms, lid lifts to −105° over 720ms, one foil highlight traverses rim for 480ms. Spray 36 transform-only gold flecks (24 on touch) 60–140px, stagger under 80ms, remove after 900ms. Focus stays on CTA. |
| MetallicWheel | Six brushed-metal sectors describing the campaign, a fixed pointer and one gift segment. Rotate 4 full turns plus a computed landing angle over 3.2s with cubic-bezier(.12,.72,.12,1). Disable spin only during rotation; on completion announce the gift range and claim action. Deterministic illustration, no random prize entitlement. |
| FoilScratchCard | Canvas foil mask over DOM gift copy. Capture the pointer, erase with destination-out using 22px brush radius. Compute coverage on a small logical grid per animation frame; reveal at 45%. Restrict touch-action:none to the scratch area and keep surrounding page scrollable. Keyboard bypass and reduced motion show the same gift. |

All templates show ₹25,000+ **Diamond** purchase = one coupon per eligible invoice; ₹90,000–₹1,00,000 grand gift, target 500 coupons, 4–5 months. Only staff verification activates the coupon. No product prices or lucky-win toast.

## Form and mock contract

`src/components/modals/LuckyBoxModal.jsx`: existing modal already has inline errors, submit state and completion focus. Extend the existing field list for this flow with optional email, a fixed-series hint and a simple trimmed-name length check. Full name required; mobile ten Indian mobile digits; blank email allowed, otherwise native email syntax. Example prefix SJ-DIA- and six suffix digits; show the exact example SJ-DIA-000123. Check startsWith(prefix), exact suffix length and ASCII digits; prefix/width are configurable. Bill amount must be finite and ≥ luckyBoxModule.minBillAmount in rupees. No multiplied coupon count.

`src/lib/luckyBox.js`: use a local mock submit implementation for the demo; bypass the existing VITE_LUCKYBOX_ENDPOINT branch and raw localStorage append. The following is the entire future adapter boundary. Use synthetic test entries for stakeholder demo. Log the structured payload once in dev with synthetic data; no production logging of personal fields. Backend can map the same keys to Admin or a later Sheet tab “Diamond Lucky Draw Entry”.

```ts
interface DiamondLuckyDrawEntry {
  storeCode:string; template:'box'|'wheel'|'scratch'; fullName:string;
  mobileNumber:string; email:string|null; invoiceNumber:string;
  billAmount:number; submittedAt:string; status:'pending_verification';
}
type SubmitEntry = (entry:DiamondLuckyDrawEntry) => Promise<{submittedAt:string}>
```

Submit once per click, lock while pending and clear values on success. Save only a session receipt flag and timestamp scoped to S002/campaign; reopen, refresh and template changes in that tab show the non-editable receipt. Blocked storage falls back to the mounted provider's memory. Display “Demo entry · no bill sent” beside the required confirmation:

> Entry submitted! Your Lucky Draw coupon code will be activated and shared with you once Shubham Jewellers verifies your bill.

## Full Details and Connect

`src/App.jsx` composes Browse, Collection, Offers, Editorial, Bharosa, Story, Visit and the enabled campaign in both layout families. Extend `src/sections/Browse.jsx` and `src/sections/Collection.jsx` with subtype choices derived from existing product.type within Diamond, Gold and Silver; propagate type through AppContext filter and preserve occasion. Keep HeartToggle, QuickView and direct “Put an Enquiry”. `src/sections/StoryVisit.jsx` keeps the production placeholder-review filter; add serviceReach and opt-in newsletter preview only when enabled (local confirmation, no collection). Show approved social links, map, phone and WhatsApp using tenantMeta/connect. Address exactly “Shivaji Chowk, Satpur Lane, Sinnar, Nashik”.

`src/components/modals/ShareQRModal.jsx`: black QR on white, four-module quiet zone, canonical https://retobiz.in/S002 from config, copy and native share, optional static inviteDownload link. Include “Media Partner & Powered by Retobiz” here and in `src/components/chrome/Footer.jsx`. No generated invite renderer. In absent optional v2 content keep existing copy/controls.

**Exit.** Open every offer presentation from each layout and directly, toggle Pasand, test native/copy Share, inspect encoded WhatsApp and Back at the original scroll. Switch all three games by touch and keyboard. Test 44% vs 45% scratch, reduced motion, invalid series, blank optional email, ₹24,999.99 vs ₹25,000, second tap, refresh and locked receipt. Network tab must show no claim POST. Test all category/subtype filters, QR scan and genuine-review-only production view. Build, validate, inspect 390/1440/2560, record results and stop.
