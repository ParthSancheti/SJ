# DESIGN.md — Shubham Jewellers on Retobiz (v2, rebuilt)

This replaces the Turn 1 system. The first version was glass, tabs and empty placeholders. This one is image-led.

## The one idea
**The jewellery floats off the page.** Every piece is a real cut-out photo with no background. It sits on soft rounded colour cards and breaks out of their edges, and the hero pieces drift in 3D space with the pointer, phone tilt and scroll. Photography does the selling, and the UI stays quiet.

Influences, synthesised rather than copied:
- **Retobiz home:** big rounded promo cards, cut-out products popping out of the card, round offer badge, Hinglish pill buttons ("Offer Dekhein")
- **Voylla:** warm editorial portraits, dome-cropped category tiles, styled surfaces (velvet, linen)
- **Sabyasachi:** one full-width portrait that sets the scale
- **Tanishq:** the trust row (caratmeter, clarity, HUID) as simple line icons with one-line proofs

## Rules
1. **No glass, no blur, no bottom tab bar, no floating dock.** The header holds Saved and WhatsApp. One floating WhatsApp button on mobile.
2. **Rounded everything, one radius scale:** 999 (pills), 28 (cards), 20 (inner media), 14 (chips). No sharp corners anywhere.
3. **Cut-outs over photos-in-boxes.** Products are shown as transparent PNG/WebP on tinted cards, never in a grey square.
4. **Depth is real:** each floating piece has a `data-depth` (0–1). Pointer, tilt and scroll move nearer pieces further. There's a soft contact shadow under each.
5. **Copy is Hinglish, short, warm.** Buttons say what happens: "WhatsApp par Poochhein", "Pasand Karein", "Showroom Dekhein".
6. **No prices on jewellery.** Offers are real jewellery-shop offers (making-charge off, old gold exchange, lucky draw).

## Themes (same layout, different photos, palette, type)
Each theme swaps the hero photo, the floating cut-out set, the palette, the display face and the card treatment.

| Theme | Mood | Hero photo | Floating set | Palette | Display / body |
|---|---|---|---|---|---|
| **Shaadi** (default) | Wedding season, marigold and maroon | Bride in maroon, temple gold | Jhumkas, kundan set, thushi | `#FFF6EA` bg, `#7A1E2C` maroon, `#F2A33A` marigold, `#2A1410` ink | Fraunces / Plus Jakarta Sans |
| **Heera** | Diamonds, after dark | Black saree, diamond necklace | Solitaire, studs, loose diamond | `#0F0D0C` bg, `#1C1916` card, `#E8CFA0` champagne, `#F6F1E8` ink | Cormorant Garamond / Manrope |
| **Darbar** | Polki and emerald heritage | Bride with polki choker, green velvet arch | Polki choker, kundan set, jhumkas | `#0E2F27` bg, `#164236` card, `#D8B46A` brass, `#F3EBD8` ink | Marcellus / Manrope |
| **Gulabi** | Light daily wear, young | Lilac kurta, rose gold | Tennis bracelet, studs, solitaire | `#FFF4F4` bg, `#F7DDE3` card, `#B4475E` rose, `#2E1A22` ink | Bricolage Grotesque / DM Sans |
| **Chandi** | Silver, indigo handloom | Indigo saree, oxidised silver | Payal, oxidised jhumkas, toe rings | `#EEF1F8` bg, `#DDE3F1` card, `#24366E` indigo, `#151C33` ink | Fraunces / Outfit |

## Page (top to bottom)
1. Thin announcement strip (one offer line)
2. Header: logo mark, links (desktop), Saved count, "WhatsApp karein" pill
3. **Hero card:** rounded, full-bleed theme photo, headline and dates on the left, 3 floating cut-outs breaking the card edge, round "Dec 30 Grand Opening" badge
4. **Aaj ke Offers:** 1 large + 2 small rounded cards, cut-out popping out (Retobiz pattern)
5. **Category domes:** Diamond / Gold / Silver as dome-topped tiles with cut-outs
6. **Collection grid:** tinted cards, cut-out centred, lifts and tilts on hover, heart + WhatsApp pill
7. **Editorial band:** full-width portrait with one line of copy (Sabyasachi scale)
8. **Bharosa row:** 4 line icons with one-line proofs (Tanishq pattern)
9. **Lucky Draw card:** dark rounded card, floating pieces, form in a modal
10. **Visit us:** address, hours, map button, call/WhatsApp
11. Footer with one Retobiz credit line

## Motion
- Hero: pieces enter with a short rise and settle, then follow pointer and tilt (max 14px × depth). Under reduced motion they're static.
- Cards: hover lifts 6px and the cut-out rotates 4° in 3D. Nothing animates on its own except a slow float on hero pieces (6s, 8px).
