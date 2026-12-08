# Phase 2 · mobile-first launch experience

Install gsap and lenis in package.json/lock. Implement this pass with real catalogue records and existing hero photos first. Frame availability must upgrade the running build on refresh without editing a flag.

## Shared controls

1. NEW `src/components/chrome/ModeDock.jsx`: `ModeDock({mode,onModeChange,offersVisible,onOffersChange,allowOffersControl})`. Two buttons “Launch Spotlight” / “Full Details” with aria-pressed. The CMS offersVisible flag determines whether offers are available at all. When available, include a compact labelled “Offers” switch to hide/show them in the current visit. Preserve selection on theme and mode changes. If disabled in CMS, omit the visitor switch. Stakeholder-only campaign stage selector reads “Invite / Opening preview”.
2. `src/context/AppContext.jsx` and `src/App.jsx` own mode, offers and stage. Initialise from a valid ?mode=spotlight|details or configured default. Preserve unrelated query parameters. Change mode via router history; restore on POP. Old section hash links resolve to Details before scroll if the named section is absent. Handle first-load anchors and subsequent header/footer clicks. Mount the dock for all six themes. Use classic Hero for the five classics; extend `src/sections/Hero.jsx` to show the invitation loop/sound control when available, preserve its still/cutouts otherwise. A shared non-promotional invitation replaces a discount CTA or announcement when suppressed. Filter header/footer Offers links and all placements when hidden.
3. NEW `src/styles/special-edition.css` imported once in App.jsx. Scope every editorial, layout and game selector with [data-theme='grand-opening'] or a purpose-specific component class. For the shared dock on classics inherit existing --surface, --ink, --gold, --line and --font-body. Leave src/styles/app.css and themes.css intact in this pass. Import a shared component rule for .mode-dock only.

```css
[data-theme='grand-opening'] {
  color-scheme: dark;
  --se-stage:#100E10; --se-velvet:#211B20; --se-paper:#FAF3E7;
  --se-foil:#FFE8A8; --se-bronze:#8B602C; --se-ink:#251F1D;
  --bg:var(--se-stage); --surface:var(--se-velvet); --ink:var(--se-paper);
  --muted:#D5C4AE; --accent:var(--se-foil); --accent-ink:var(--se-stage);
  --gold:#D6AF67; --line:rgba(255,232,168,.35);
  --font-display:'Cormorant Garamond',Georgia,serif;
  --font-body:Manrope,'Plus Jakarta Sans',system-ui,sans-serif;
  --se-title:clamp(2.75rem,6vw,6rem); --se-h2:clamp(2rem,4vw,3.75rem);
  --se-body:clamp(1rem,1.1vw,1.125rem);
}
```

At 390 use 20px content gutters, hero type 1.02 leading, 16px body/1.55 and ≥44px controls. Dock sits just below header in flow, sticky with a safe-area-aware top offset while scrolling. Dark #211B20 solid base; under @supports backdrop-filter apply rgba(24,20,23,.86) and blur(12px) only to the compact dock. Add 1px champagne edge, a 480ms highlight sweep on segment change and high-contrast focus ring. On classics respect appropriate theme colours. At 1440 cap reading grid at 1280px; at 2560 cap image plane at 1720×760 in a full-width velvet stage. Clamp common classic token colours on Special shared cards/buttons as necessary: inspect actual computed contrast in each state.

## Scrollable jewellery box

NEW `src/sections/SpecialHero.jsx`, NEW `src/hooks/useHeroSequence.js`. Contract `useHeroSequence({stageRef,canvasRef,pattern,count,reduced}): 'poster'|'sequence'|'fallback'`. Browser paths use /assets/special/, never /public/. Flow delivery is 60 sequential images starting at frame_001.webp. A partially copied sequence must leave the UI usable.

- Paint a real picture with high-priority art-directed hero source; fall through to hero/noir-mobile.webp or noir-1536.webp on error. Keep heading, dates from launchDates, launch WhatsApp CTA and an inline media control in HTML above it at all times. Dates must remain visible at 390 even though the classic announcement bar is hidden. Put the canvas behind type with pointer-events:none.
- Use a CSS sticky media stage inside a section approx 175svh mobile / 195svh desktop. Start ScrollTrigger at 'top top', end at 'bottom bottom', scrub 0.25s. For progress p request round(p × (count−1))+1. Draw via requestAnimationFrame only when index or canvas size changes. Measure bounds with ResizeObserver; cap DPR at 1.5 touch / 2 desktop. Draw using cover/focal crop; on a narrow screen keep the box centred at 57% of the source width, on the desktop reserve left space for copy.
- Probe first and last using image decode and a valid naturalWidth (Vite can return HTML for a missing asset). Draw first usable frame before revealing canvas, then prefetch ±4 frames toward travel; at most 3 decodes in flight, 12 decoded frames cached, evict distant ones. Fast-scroll requests latest desired pose, discards stale completions. Hold nearest cached pose during a miss; fall back to film/still on decode failure. Skip broken probes until the next mount. Abort/ignore late loads and dispose triggers, ticker and observers on unmount. A refresh after frames arrive selects the sequence.
- Frames absent: try configured silent looping MP4 muted/playsInline with poster visible until playing. Otherwise render a layered still, separate loose diamond plane and a sweeping champagne edge. Across a mobile scroll move foreground 48–64px, background 14–24px, zoom image 1.00→1.08. Horizontal touch drag tilts the art up to ±7° and returns in 240ms; use touch-action:pan-y, do not intercept vertical scrolling. Type and buttons stay stationary. Respect reduced motion (static open pose), save-data (poster and manual play), hidden tab and offscreen state. Supply pause for ambient motion.
- Optional soundInvite holds a real voiced clip when delivered. A tap explicitly opens the inline video with sound, captions/accessible transcript; suspend canvas until close. With no voiced file, omit sound affordance. Native touch scroll drives full ScrollTrigger choreography. Optionally enable Lenis on wheel devices with one GSAP ticker driving lenis.raf(time × 1000), autoRaf false and scroll → ScrollTrigger.update. Kill on leaving hero layout. One engine owns each transform.
- NEW `src/sections/Spotlight.jsx`: order is hero (selected by theme in App), one eligible hero offer, paper proof spread, Signature Diamond Preview, “Poora Collection Dekhein →”, reels, showroom invite. Export existing ProductCard from `src/sections/Collection.jsx` for reuse. Select configured four diamond SKUs in order; skip missing IDs, fill from catalogue up to four. Preserve HeartToggle/Quick View and direct enquiry, label “Put an Enquiry”. The CTA sets Details, resets filters to all and focuses #collection after mount; browser Back restores Spotlight.
- Render reels as a horizontal snap list inside its own overflow container, poster-first, one visible muted loop at a time. When source is null use a labelled still. Pause on exit. Give Visit the actual address, directions and contextual WhatsApp. Render the full existing page sections in classic Details; both modes and six themes consume the same data.

**Exit.** Build, validate and use both principal browser sizes plus the ultrawide cap. On 390 scroll slowly forward/back, then fling: verify lid changes with the thumb, type stays readable and buttons work. Test complete, missing and interrupted frames using local assets or a temporary synthetic sequence in an isolated preview; remove test files. Test failed video, blocked autoplay, reduced motion and sound if supplied. Switch all six themes, both modes and offers on/off. Like a signature SKU, open its enquiry, jump to all 15 pieces, then Back. Record actual observed paths, screenshot and results in PROGRESS.
