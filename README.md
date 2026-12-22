# Retobiz: five local businesses, one platform

One React + Vite app with five storefronts and a Home that opens them. Each storefront has its own look, data file and stylesheet. All enquiries go to WhatsApp (Instagram DM for the influencer).

| Address | Business | Main thing you can do there |
|---|---|---|
| `/` | Home | Pick one of the five shops |
| `/jewellery` | Shubham Jewellers | Swipe the pieces on the stage, open the gift |
| `/medical` | Aarogya Medical | Photo of the parchi, a few taps, WhatsApp |
| `/influencer` | Ashish Lagad | See brand reels, build a hook, book on DM |
| `/grocery` | Dhanyaghar Kirana (sample brand) | Tap items into a list, send it |
| `/solar` | Oon Rooftop Solar (sample brand) | Drag through one day, turn a bill into a roof plan |

Old links still work: `/S002`, `/S002/offer/:id` and `/offer/:id` open Jewellery.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/, one index.html per address so WhatsApp previews are right
npm run preview    # http://localhost:4173
npm run validate   # checks all five data files and that no shop uses another's files
```

## Where things live
| | Data | Code |
|---|---|---|
| Jewellery | `src/data/storeData.json` | `src/jewellery`, `src/opening`, `src/sections`, `src/styles` (`jewel.css` is the current look) |
| Medical | `src/data/medicalStoreData.json` | `src/medical` (`modern.css` is the current look) |
| Influencer | `src/data/influencerData.json` | `src/influencer` |
| Grocery | `src/data/groceryData.json` | `src/grocery` |
| Solar | `src/data/solarData.json` | `src/solar` |
| Shared | | `src/shared` (switching, floating nav, dialogs, WhatsApp links), `src/home` |

**Keeping shops separate.** Each shop's CSS is imported as text and mounted by `useScopedStyles` only while that shop is open. Import a shop's stylesheet with `?inline`, never plainly, or it will reach the other four.

**Adding a sixth shop.** Add it to `src/shared/verticals.js`, give it a data file and a folder using `VerticalShell`, then add its page to `scripts/pages.mjs`.

## Themes and views
Every shop has six themes and two views in its menu. On phones, each shop's main sections sit in one bar, with its main action as the button beside it (`src/shared/dock`). To link to a theme, add `?theme=`:
- Medical: `clinic`, `hospital`, `family`, `sand`, `night`, `special`
- Influencer: `tunnel`, `label`, `bike`, `diwali`, `kurta`, `monsoon`
- Grocery: `methi`, `haldi`, `mirchi`, `vangi`, `raddi`, `ratri`
- Solar: `subah`, `dupar`, `sandhya`, `raat`, `pavsala`, `gacchi` (each opens the house at that hour)

## Gift games
Four ways to open one gift, in every shop and every Jewellery theme: **Lucky Box** (hold or tap), **Spin Wheel** (flick it), **Jackpot** (pull the lever) and **Scratch Card**.
- Code: `src/shared/games`. Colours per shop: `looks.json`. Pictures: `public/assets/games/<look>`.
- Prizes, odds and wording: `openingRewards` in each data file. `art` is the prize picture, `sign` is the word the Jackpot letters settle on (11 characters at most).
- One gift per phone: whichever game is played, the same gift and code come up. The three matching pictures on the Jackpot always show the real prize.
- The prize is picked in the browser until `VITE_REWARD_ENDPOINT` is set. While codes are previews, the reveal shows a "Demo: naya gift" link that clears the saved gift. It disappears once the server issues codes.
- The first game a visitor sees: `drawTemplates.selected` for Jewellery, `openingRewards.defaultGame` for the others.

## Before launch
- **Gifts:** each shop must confirm its prizes and odds. Ashish's four gifts are samples written for this template.
- **All shops:** real WhatsApp and phone numbers, hours, licence numbers and share URLs. The validators list what is still a placeholder.
- **Influencer:** the follower and view counts were read on 22 Dec 2026. Update them in `influencerData.json`. Get Ashish's OK on the booking steps and the shops shown.
- **Solar:** `subsidy.status` is `paused` because new PM Surya Ghar applications were on hold when this was written. Change it when they reopen. Tariff slabs are MSEDCL 2026-27.
- **Medical:** the opening-week camp ended on 21 Dec. The hero has already gone back to the store headline; the camp offer card is still in `activeOffers`.
- **Grocery and Solar** are sample brands with AI-made pictures.

## Jewellery: themes
Pick one from the menu in the header, or add `?theme=` to the URL:

| `?theme=` | Mood | Hero |
|---|---|---|
| `shaadi` (default) | Marigold and maroon, bridal gold | Bride, temple gold |
| `heera` | Diamonds after dark | Black saree, diamond necklace |
| `darbar` | Emerald and brass, polki | Bride with polki choker |
| `gulabi` | Blush, light daily wear | Lilac kurta, rose gold |
| `chandi` | Indigo and silver | Indigo saree, oxidised silver |

Each theme changes the hero photo, floating pieces, headline copy, editorial band, palette and fonts. The design language is in `DESIGN.md`.

## Jewellery: hero video
The Shaadi hero video is in your Google Flow project. Download it and save it as `public/assets/hero/shaadi-loop.mp4`. It plays automatically and falls back to the photo if the file is missing or the visitor prefers reduced motion.

## Jewellery: content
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

## More jewellery images
See `AI_TOOLS_PLAYBOOK.md` for the prompts and `scripts/build_assets.py` for processing.
