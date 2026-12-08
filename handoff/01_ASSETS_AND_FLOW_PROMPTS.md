# Asset run · generate once, reuse everywhere

All destinations are **new** under `public/assets/special/`. Browser URLs start at `/assets/`. Export actual WebP files. Where a piece represents stock, attach the approved reference for that SKU. Use the five prompts independently.

| Filename / export | Paste into Image Gen |
|---|---|
| facet-invite-wide.webp · 2400×1200 | Photograph one six-prong white-gold solitaire resting on graphite velvet. Warm champagne sidelight from upper right, a cool fill that separates each facet, dark detail in the fabric. Low three-quarter macro, ring in right third, left half quiet for live type. Luxury optical realism, 2:1 horizontal. No typography, logos, watermark or sparkles pasted over the diamond. |
| facet-invite-portrait.webp · 1080×1350 | Match the attached wide solitaire exactly: same prongs, diamond, graphite velvet and warm champagne sidelight. Recompose vertically, crown in upper middle third, dark continuous lower third for the dates. Fine natural fibres, crisp facet edges, 4:5. No text, logo or watermark. |
| setting-bench.webp · 1800×1200 | Editorial macro of a jeweller's fingertips guiding a burnisher onto one prong of the reference solitaire. Show actual contact, anatomically credible grip, aged bench and a graphite velvet pad, warm champagne sidelight, subtle steel reflections. Crop faces out. Horizontal 3:2. No text, logos, certificates or watermark. |
| diamond-profile.webp · 1200×1200 | Side profile of a loose round brilliant held by two slim steel tweezer tips. Girdle and pavilion sharp, pale warm inspection paper over a graphite velvet bench, champagne sidelight across one facet, natural clear diamond. Square 1:1 museum study. No labels, lettering, logo or watermark. |
| draw-velvet-box.webp · 1080×1350 | Closed graphite velvet ring case with an unmarked champagne-metal rim, front three-quarter view on matching velvet, crisp hinge and lid seam, generous clearance above lid. Warm side light, convincing contact shadow, restrained specular edge. 4:5. No text, logo or watermark. |

## Flow · four-second edit

Check the account's **Frames to Video / First and last** model and duration before spending credits. Use Veo 3.1 Lite if the UI supports the two anchors together; otherwise use the available first-and-last-frame model and record it. Google lists retirement dates for the earlier Fast and Quality variants. If four seconds is unavailable, generate one continuous take and retime the entire accepted take to four seconds so the final pose survives. [Google Flow model support](https://support.google.com/flow/answer/16352836)

**Start frame prompt.** Locked tripod still, 16:9 landscape. Closed graphite velvet ring box on a matte graphite table. Hinge axis horizontal; base centred at 57% frame width, box occupies 24% frame width so the entire lid survives a central 4:5 crop. Three-quarter frontal 70mm lens. Thin champagne sidelight outlines the lid silhouette. Empty shadow on left for live type. No text, logos or watermark.

**End frame prompt.** Edit the supplied start still: identical pixel framing, base footprint, lens, table, shadow direction and hinge. Open the same lid to 105 degrees. Reveal one six-prong white-gold solitaire, warm gold rim light, one crisp facet catching the light. Keep full lid inside both crop guides. No text, logos or watermark.

**Transition prompt.** Use the supplied closed and open plates as exact endpoints. Four continuous seconds, locked static camera. 0–0.5s hold closed in silhouette; 0.5–2.8s lid opens smoothly about the fixed rear hinge while one champagne highlight travels around its rim; 2.8–3.6s one facet blooms, 3.6–4.0s hold the open solitaire. Anchor the base and horizon. Zero zoom, drift, dolly, orbit, focus pumping, cuts, morphing or extra rings. No titles, sound or watermark. Approve first, middle and last frames at both crops.

**Export in PowerShell** from repo root. Save the approved exact 4s silent MP4 to `public/assets/special/hero-loop.mp4`. Use a fresh frames folder; verify a previous export before replacing it. FFmpeg's quality setting alone cannot guarantee maximum bytes. This loop reduces quality then resolution and fails if any frame still exceeds 40,000 bytes.

```powershell
$frames = 'public/assets/special/frames'
New-Item -ItemType Directory -Force $frames | Out-Null
$ok = $false
foreach ($preset in @(@(960,72), @(960,58), @(800,54), @(720,46))) {
  $width, $quality = $preset
  ffmpeg -hide_banner -loglevel error -y -i public/assets/special/hero-loop.mp4 -an -vf "fps=15,scale=${width}:-2:flags=lanczos" -frames:v 60 -start_number 1 -c:v libwebp -compression_level 6 -quality $quality "$frames/frame_%03d.webp"
  if ($LASTEXITCODE -ne 0) { throw 'FFmpeg failed' }
  $files = @(Get-ChildItem -Path "$frames/frame_*.webp")
  $ok = $files.Count -eq 60 -and @($files | Where-Object Length -gt 40000).Count -eq 0
  if ($ok) { break }
}
if (!$ok) { throw 'Check duration, folder contents and byte budget before delivery' }
```

Confirm frame_001.webp and frame_060.webp show the two intended poses. Inspect facets at 390px and large desktop; regenerate from a cleaner source if compression smears the stone. Fifteen sampled poses per source second yield sixty scroll-addressable states; the browser schedules draws at display cadence.

| Missing asset | Existing fallback, relative to public/assets/ |
|---|---|
| Wide / portrait invite | hero/noir-1536.webp, hero/noir-1024.webp, hero/noir-mobile.webp |
| Bench / diamond profile / box | hero/emerald-1024.webp as a heritage portrait (adjust caption), cutouts/loose-diamond-800.webp, cutouts/gift-box-800.webp |
| Frames or film | Painted hero still + cutouts/loose-diamond-400.webp with scroll depth and foil sweep. A real film, when present, takes precedence over the moving still. |
| Reels / signature pieces | Capture the actual catalogue image.src and image.srcSmall for SJ-DIA-001, SJ-DIA-005, SJ-DIA-003, SJ-DIA-002. Render still studies when a clip is absent. |
| Share | og/share-1200x630.webp for link preview. Optional approved ready-made invite file downloads directly. |

Record filenames, byte maximum, runtime, actual Flow model and crop checks in PROGRESS. No app edits during the asset run.
