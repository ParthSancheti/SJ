# AI_TOOLS_PLAYBOOK.md — how this site's images and video were made

Read this before generating more assets, so new images match the existing set.

## What exists (Dec 6, 2026)
- **5 hero photos** (ChatGPT, 1536×1024): `shaadi`, `noir`, `emerald`, `gulabi`, `chandi`
- **17 cut-outs** (ChatGPT, 1254² → 1024²): one per SKU + `loose-diamond` + `gift-box`
- **1 hero video** (Google Flow, Omni 1.2 Flash, 8s, 720p, 16:9), animated from `hero-shaadi`. It's in the Flow project "Radiant Bride by Diya Light". Download it and save as `public/assets/hero/shaadi-loop.mp4`. The Shaadi hero plays it automatically and falls back to the still if it's missing.

## Prompt recipes that worked
**Hero (wide 3:2):**
> Editorial jewellery photo of an Indian [woman/bride] in [outfit + colour] wearing [jewellery], [light], [backdrop], subject on the right side of frame. Wide 3:2 landscape. No text, no logo, no watermark.

**Cut-out (square):**
> Product cutout photo of [piece, metal, key detail], centered, flat pure white background, soft even studio light, no shadow, sharp detail. Square 1:1. No text, no logo, no watermark.

Use **pure black** instead of white for silver, white gold and loose diamonds, so the edges don't vanish. Then add the id to `BLACK_KEY` in `scripts/build_assets.py`.

Follow-ups in the same chat ("Next, same style: …") keep the lighting consistent.

## Turning images into site assets
1. Save originals to `raw_assets/` as `cut-<SKU>.png` or `hero-<name>.png`.
2. `pip install pillow numpy`, then `python scripts/build_assets.py`. This removes the background, trims, and writes 800/400 WebP cut-outs and desktop/tablet/mobile heroes.
3. `python scripts/validate_store.py`

## Google Flow (video)
flow.google.com → New project → Upload the hero still → in the agent panel ask for "an 8 second landscape 16:9 video using my uploaded image as the first frame", describing slow, subtle motion only. Flow asks you to approve the credit cost before it generates.
