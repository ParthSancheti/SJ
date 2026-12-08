# Phase 1 · runnable data and routing foundation

Read PROGRESS, inspect the files below, capture classic baselines at 390×844 and 1440×900. This phase ends with working links and a readable basic detail page. Every path marked NEW is proposed; others exist today.

## 1 · Fixture and contract

In `src/data/storeData.json` set schemaVersion to 2.1.0. Merge these **seven new root properties** without replacing the root. Filenames inside specialEdition resolve under /assets/special/ at runtime. Optional media may be absent.

```json
{
  "specialEdition": {
    "previewTheme": "grand-opening",
    "headline": "Sinnar, heere dekhne aaiye.",
    "deck": "Sinnar ka pehla dedicated IGI-certified diamond showroom. Aapko parivaar ke saath nimantran hai.",
    "wide": "facet-invite-wide.webp",
    "portrait": "facet-invite-portrait.webp",
    "craft": "setting-bench.webp",
    "profile": "diamond-profile.webp",
    "box": "draw-velvet-box.webp",
    "loop": "hero-loop.mp4",
    "soundInvite": null,
    "frames": {
      "pattern": "frames/frame_%03d.webp",
      "count": 60
    },
    "signatureTitle": "Signature Diamond Preview",
    "signatureSkus": [
      "SJ-DIA-001",
      "SJ-DIA-005",
      "SJ-DIA-003",
      "SJ-DIA-002"
    ],
    "collectionCta": "Poora Collection Dekhein →",
    "craftTitle": "Heere ki pehchaan, paas se.",
    "craftBody": "Prong ki pakad dekhiye. Phir stone ki IGI report aur gold setting ka hallmark showroom mein samajhiye.",
    "credit": "Media Partner & Powered by Retobiz",
    "inviteDownload": null
  },
  "modeConfig": {
    "defaultMode": "spotlight",
    "offersVisible": true,
    "stage": "invite",
    "stakeholderPreview": true
  },
  "reels": [
    {
      "id": "setting",
      "title": "Setting ko paas se dekhiye",
      "posterSku": "SJ-DIA-001",
      "video": null
    },
    {
      "id": "light",
      "title": "Roshni mein halo studs",
      "posterSku": "SJ-DIA-005",
      "video": null
    },
    {
      "id": "finish",
      "title": "Bracelet ki finishing",
      "posterSku": "SJ-DIA-003",
      "video": null
    }
  ],
  "serviceReach": {
    "title": "Sinnar mein milte hain",
    "body": "Shivaji Chowk, Satpur Lane, Sinnar, Nashik. Showroom aane ka raasta WhatsApp par poochhein."
  },
  "newsletter": {
    "enabled": false,
    "label": "Showroom ki khabrein",
    "consent": "Mujhe showroom ke updates email par bhejein."
  },
  "drawTemplates": {
    "selected": "box",
    "options": [
      "box",
      "wheel",
      "scratch"
    ],
    "partner": "Krishna Diamond",
    "giftMin": 90000,
    "giftMax": 100000,
    "couponTarget": 500,
    "durationMonths": [
      4,
      5
    ],
    "couponsPerInvoice": 1,
    "seriesPrefix": "SJ-DIA-",
    "seriesDigits": 6,
    "emailLabel": "Email (optional)",
    "confirmation": "Entry submitted! Your Lucky Draw coupon code will be activated and shared with you once Shubham Jewellers verifies your bill."
  }
}
```

Append this **one object** to themes. Keep the first five intact, including their original IDs, hero images and CSS gradients. Keep defaultTheme and tenantMeta variation metadata as supplied.

```json
{
  "id": "grand-opening",
  "name": "Grand Opening Special Edition",
  "swatch": [
    "#100E10",
    "#FFE8A8"
  ],
  "hero": {
    "image": {
      "desktop": "/assets/hero/noir-1536.webp",
      "tablet": "/assets/hero/noir-1024.webp",
      "mobile": "/assets/hero/noir-mobile.webp",
      "alt": "A woman in a black silk saree wearing a diamond necklace and diamond drop earrings"
    },
    "eyebrow": "Sinnar ka pehla Diamond Showroom",
    "headline": "Sinnar, heere dekhne aaiye.",
    "subheadline": "Shivaji Chowk par hamare naye diamond showroom ka nimantran.",
    "floating": [
      "SJ-DIA-001",
      "loose-diamond",
      "SJ-DIA-005"
    ]
  },
  "editorial": {
    "image": {
      "desktop": "/assets/hero/gulabi-1536.webp",
      "tablet": "/assets/hero/gulabi-1024.webp",
      "mobile": "/assets/hero/gulabi-mobile.webp",
      "alt": "A young woman in a lilac kurta wearing rose gold diamond studs, a tennis bracelet and a solitaire ring"
    },
    "line": "Ek heera, poori zindagi.",
    "sub": "Engagement se anniversary tak."
  },
  "featuredCategory": "diamond"
}
```

Append these three **elements** to activeOffers, keeping offer-making, offer-exchange and offer-bridal. Their legacy CTAs remain well-formed for compatibility; the new teaser uses navigation. The detail page owns its separate WhatsApp CTA.

```json
[
  {
    "id": "heere-ki-pehchaan",
    "title": "Heere ki pehchaan",
    "description": "Loupe ke neeche setting dekhiye, phir report padhiye.",
    "type": "launch",
    "kicker": "Shubham Jewellers · Sinnar",
    "size": "large",
    "visual": [
      "SJ-DIA-001",
      "loose-diamond"
    ],
    "cta": {
      "label": "Poora dekhein",
      "action": "whatsapp",
      "target": "",
      "whatsappTemplateKey": "offerEnquiry"
    },
    "isActive": true,
    "sortOrder": 0,
    "detail": {
      "placement": "hero",
      "stage": "both",
      "category": "diamond",
      "hook": "Loupe ke neeche setting dekhiye, phir report padhiye.",
      "paragraphs": [
        "Solitaire ka side profile dekhiye. Prongs aur finish ko showroom mein paas se dekh sakte hain.",
        "Team se apne chune hue stone ki report samjhaane ko kahiye."
      ],
      "eligibility": [
        "Diamond dekhne aane wale sabhi mehmaan."
      ],
      "terms": [
        "Report usi stone ke liye dekhein."
      ],
      "validity": "Digital invite se · appointment showroom se confirm karein",
      "gallery": [
        "/assets/cutouts/SJ-DIA-001-800.webp",
        "/assets/cutouts/loose-diamond-800.webp"
      ]
    }
  },
  {
    "id": "diamond-viewing",
    "title": "Parivaar ke saath diamond viewing",
    "description": "Studs aur bracelet ek saath roshni mein dekhiye.",
    "type": "bridal",
    "kicker": "Shubham Jewellers · Sinnar",
    "size": "small",
    "visual": [
      "SJ-DIA-005",
      "SJ-DIA-003"
    ],
    "cta": {
      "label": "Poora dekhein",
      "action": "whatsapp",
      "target": "",
      "whatsappTemplateKey": "offerEnquiry"
    },
    "isActive": true,
    "sortOrder": 4,
    "detail": {
      "placement": "editorial",
      "stage": "both",
      "category": "diamond",
      "hook": "Studs aur bracelet ek saath roshni mein dekhiye.",
      "paragraphs": [
        "Apni pasand WhatsApp par bhejein. Showroom team se milne ka waqt tay karein."
      ],
      "eligibility": [
        "Showroom appointment par."
      ],
      "terms": [
        "Piece aur slot ki uplabdhata team se confirm karein."
      ],
      "validity": "Digital invite se · appointment showroom se confirm karein",
      "gallery": [
        "/assets/cutouts/SJ-DIA-005-800.webp",
        "/assets/cutouts/SJ-DIA-003-800.webp"
      ]
    }
  },
  {
    "id": "krishna-diamond-draw",
    "title": "Krishna Diamond Lucky Draw",
    "description": "Diamond ki ₹25,000+ kharidi par ek coupon.",
    "type": "luckyDraw",
    "kicker": "Shubham Jewellers · Sinnar",
    "size": "small",
    "visual": [
      "gift-box",
      "SJ-DIA-001"
    ],
    "cta": {
      "label": "Poora dekhein",
      "action": "modal:luckyBox",
      "target": ""
    },
    "isActive": true,
    "sortOrder": 4,
    "detail": {
      "placement": "strip",
      "stage": "opening",
      "category": "diamond",
      "hook": "Diamond ki ₹25,000+ kharidi par ek coupon.",
      "paragraphs": [
        "Grand gift ₹90,000–₹1,00,000. Abhiyaan 4–5 mahine chalega; lakshya 500 coupons.",
        "Bill verify hone ke baad team coupon share karegi."
      ],
      "eligibility": [
        "Eligible diamond invoice ka amount kam se kam ₹25,000."
      ],
      "terms": [
        "Ek eligible invoice par ek coupon. Gift ka turant allotment nahi hota."
      ],
      "validity": "30 Dec se · 4–5 mahine, final tareekh showroom se",
      "gallery": [
        "/assets/cutouts/gift-box-800.webp",
        "/assets/cutouts/SJ-DIA-001-800.webp"
      ]
    }
  }
]
```

For the existing three offers add an optional `detail` object by ID using the complete objects below; leave their original fields intact. Where description is already the hook it can remain the display fallback.

```json
{
  "offer-making": {
    "stage": "opening",
    "category": "diamond",
    "placement": "hero",
    "validity": "Opening season · 31 Dec tak",
    "hook": "Diamond jewellery ki making charges par.",
    "paragraphs": [
      "Diamond jewellery ki making charges par."
    ],
    "eligibility": [
      "Showroom se applicable designs aur final terms confirm karein."
    ],
    "terms": [
      "Showroom se applicable designs aur final terms confirm karein."
    ],
    "gallery": [
      "/assets/cutouts/SJ-DIA-001-800.webp"
    ]
  },
  "offer-exchange": {
    "stage": "opening",
    "category": "gold",
    "placement": "strip",
    "validity": "Showroom confirmation par",
    "hook": "Purane sone ki purity saamne check karvaayein.",
    "paragraphs": [
      "Purane sone ki purity saamne check karvaayein."
    ],
    "eligibility": [
      "Assessment ke baad exchange terms samjhein."
    ],
    "terms": [
      "Assessment ke baad exchange terms samjhein."
    ],
    "gallery": [
      "/assets/cutouts/SJ-GLD-004-800.webp"
    ]
  },
  "offer-bridal": {
    "stage": "both",
    "category": "gold",
    "placement": "editorial",
    "validity": "Appointment par",
    "hook": "Apne parivaar ke saath bridal pieces dekhiye.",
    "paragraphs": [
      "Apne parivaar ke saath bridal pieces dekhiye."
    ],
    "eligibility": [
      "Slot aur pieces WhatsApp par confirm karein."
    ],
    "terms": [
      "Slot aur pieces WhatsApp par confirm karein."
    ],
    "gallery": [
      "/assets/cutouts/SJ-GLD-002-800.webp"
    ]
  }
}
```

In `storeData.schema.json` extend the existing descriptive type notation to match these examples; mark new fields optional. In `scripts/validate_store.py` retain forbidden-key, SKU and asset checks, add signature/poster/offer gallery references and unique offer IDs. The old modal CTA constraint describes the legacy action, not the routed teaser; validate an accepted draw type and a resolvable offer ID instead. Missing optional future media filenames are expected until supplied. Preserve genuine errors on required /assets paths.

## 2 · Theme and routes

- `package.json` / `package-lock.json`: install `react-router-dom@6` (compatible API family for React 18). Mount BrowserRouter once in `src/main.jsx`. In `src/App.jsx` keep AppProvider mounted above Routes; render the existing page at / and /S002, and NEW `src/sections/OfferDetail.jsx` at /offer/:id and /S002/offer/:id. Implement a basic complete page now using title, gallery, terms, WhatsApp and Back; Pass 3 adds polish. Read id via useParams. An unavailable offer gets a clear message and profile link. A static host needs an SPA history fallback for hard refresh. Local Vite already serves the app.
- `src/context/AppContext.jsx`: pass specialEdition?.previewTheme ?? defaultTheme to useTheme. Existing useTheme(query → localStorage → fallback) still accepts the IDs from store.themes. Inspect `src/hooks/useTheme.js` and `src/components/chrome/ThemePicker.jsx`; they already iterate the list. In `src/data/themes.js` reuse Heera's font URL and assign #100E10 to THEME_COLOR for grand-opening. Add the ID to index.html's before-paint allowlist and use the same default precedence in `vite.config.js` for __STORE_THEME__. Preserve ?sku, ?theme and retobiz:theme.
- Add NEW `src/lib/offers.js` exporting `visibleOffers(store, stage, offersVisible)`. Gate by isActive, validTo and stage; for legacy making/exchange use opening. Missing extensions on a genuine v2 fixture use existing isActive/isCurrent behaviour. Keep old v2 default page in Details when modeConfig is absent. Within v2.1, use explicit CMS stage (invite initially, opening on Dec 30). Serve the same selector for nav, placements, saved offers and direct URLs. Hide the existing discount announcement in invite stage across themes. Stakeholder preview can override stage in memory; no public query activates unpublished controls.
- In `src/sections/Offers.jsx` change the existing OfferCard action from resolveCta to a Router Link; choose /S002/offer/:id from /S002 and /offer/:id from /. Pass location and clicked offer ID in navigation state. Preserve SKU query links, section anchors and theme switching. Keep profile-only overlays on the profile; render the shared claim modal on detail when introduced.

## 3 · One WhatsApp entry point

In `src/lib/whatsapp.js` export `buildWhatsAppUrl(store, context): string`. Context is the following union; Product and Offer refer to one existing catalogue or activeOffers record. Resolve product names, SKU, collection and category from the fixture. Resolve category for an offer from detail.category or the first catalogue SKU in visual. Include title/category when applicable, storeCode and canonical page URL. Format once with fill, normaliseNumber and waLink. Keep existing exported productEnquiryLink, generalEnquiryLink, offerEnquiryLink, launchRsvpLink, shortlistEnquiryLink and templateLink callable; delegate downwards without recursion. No new wa.me strings in components.

```ts
type Enquiry = {kind:'product';product:Product} | {kind:'offer';offer:Offer}
  | {kind:'launch'} | {kind:'shortlist';products:Product[]} | {kind:'general'}
```

## Exit

Build + validate. Verify blank storage → grand-opening; each old ?theme= ID; reload saved selection; /S002?sku=SJ-DIA-001; /S002?theme=heera#collection; both detail aliases on reload; missing ID; WhatsApp percent-encoding and S002 reference. Remove optional data in a temporary test copy and confirm old defaults, then restore. Compare all five classic baselines, inspect 390/1440/2560, update PROGRESS, stop.
