# Shubham Jewellers × Retobiz — jewellery showroom site

Image-led, mobile-first showcase for Shubham Jewellers (S002), Sinnar. Real AI-generated jewellery cut-outs float off rounded cards with depth (pointer, phone tilt, scroll). Five themes share one data file. No prices, no cart: enquiries go to WhatsApp.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ (placeholder reviews removed)
npm run preview    # http://localhost:4173
```

## Themes
Use the **Theme** pill in the header, or add `?theme=` to the URL:

| `?theme=` | Mood | Hero |
|---|---|---|
| `shaadi` (default) | Marigold and maroon, bridal gold | Bride, temple gold |
| `heera` | Diamonds after dark | Black saree, diamond necklace |
| `darbar` | Emerald and brass, polki | Bride with polki choker |
| `gulabi` | Blush, light daily wear | Lilac kurta, rose gold |
| `chandi` | Indigo and silver | Indigo saree, oxidised silver |

Each theme changes the hero photo, floating pieces, headline copy, editorial band, palette and fonts. The design language is in `DESIGN.md`.

## Hero video
The Shaadi hero video is in your Google Flow project. Download it and save it as `public/assets/hero/shaadi-loop.mp4`. It plays automatically and falls back to the photo if the file is missing or the visitor prefers reduced motion.

## Content
Everything is in `src/data/storeData.json`: themes, offers, products, Hinglish UI copy, WhatsApp message templates. Run `python scripts/validate_store.py` after editing.

**Replace before launch** (the validator lists them):
- the WhatsApp number and phone (`910000000000` now)
- the share URL
- hours and socials
- confirm each offer with the store
- real reviews

Production builds hide placeholder reviews.

`?sku=SJ-DIA-001` opens that piece directly. WhatsApp enquiry messages include this link.

Lucky Draw entries are kept in the browser unless you build with `VITE_LUCKYBOX_ENDPOINT=https://…`.

## More images
See `AI_TOOLS_PLAYBOOK.md` for the prompts and `scripts/build_assets.py` for processing.
