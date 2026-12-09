# Medical vertical (/medical) — Aarogya Medical & Wellness (mock)

## Routes
- /medical (two views: ?mode=spotlight "Opening week", ?mode=store "Full store"; ?theme=<id>)
- /medical/offer/:id (back keeps scroll, sticky WhatsApp + call, terms, eligibility)
- Jewellery three-dots menu → Business → Medical; Medical three-dots → Business → Jewellery.

## Isolation (zero regression)
- src/medical/* is its own lazy chunk (own context, header, CSS, fonts). Jewellery code untouched except:
  App.jsx router split + 1 "Business" group in CustomizeMenu.
- Pixel test: 26 jewellery screens (6 themes × 2 modes × 390/1440 + offer page) identical before/after.

## Data / CMS
- src/data/medicalStoreData.json mirrors the jewellery shape (tenantMeta, themes, modeConfig, activeOffers+detail,
  categories, catalogue, openingRewards, trustPillars, story, reviews, whatsappTemplates, placeholderFields)
  + medical keys (license, hours, services, quickActions, careTips, offerDisclaimer, campaign).
- npm run validate checks both files. Medical validator also blocks prescription-drug wording in offers/catalogue/rewards.

## Compliance choices (reviewed with Gemini, checked by Claude; not legal advice)
- Green cross only (red cross on white is a protected emblem in India).
- No prescription medicine named, pictured or discounted; offers say "not valid on Schedule H/H1/X".
- Diabetes/BP shown as devices + a free refill *service*, no remedy claims.
- No pharmacist portrait as promotion; licence/pharmacist reg. shown as dry statutory info.
- Rewards are free checks, delivery, device discounts; "no purchase required"; skip link; sound off by default.
- Reviews are marked "Sample" until real Google reviews are added.

## Before launch
Replace: WhatsApp/phone, licence no., GSTIN, pharmacist reg., Sunday hours, reviews, prizes. Have a local lawyer/chemist association check the offer wording.

## v2 (9 Dec, night)
- Rounded, modern skin: pill buttons, 24–32px cards, Plus Jakarta Sans, soft shadows.
- Jewellery anatomy restored for CMS parity: announcement bar, mode dock (Opening week / Full store + Offers toggle),
  dome category tiles with images, catalogue filter chips + product quick-view sheet, full-bleed editorial band,
  short-visuals (reels) strip, dark footer.
- 4 more product cut-outs (vitamins, sunscreen, baby care, ORS); 13 product photos, 6 image tiles on phone.
- Shared scratch engine (src/components/ui/ScratchSurface.jsx) for both verticals: swipe hint, coin cursor,
  foil flakes, progress ring, dissolve-from-finger reveal, desktop tilt, reduced-motion fallback.
- Ultra-wide (2000px+) frame widened on both verticals.
