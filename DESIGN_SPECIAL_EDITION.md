# Grand Opening Special Edition · Shubham Jewellers

## December 8 rebuild

The public order is the invitation or grand opening, the reason to visit, and then a clear next step. Use the following order for the three entry points:

| Entry point | Page order |
| --- | --- |
| Digital Invite | Full viewport invitation and showroom dates, diamond preview, IGI and hallmark proof, signature pieces, visit. |
| Grand Opening Spotlight | Full viewport opening announcement, Lucky Draw, opening offers with terms, diamond proof and signature pieces, visit. |
| Full Details | Keep the event masthead, then show the full offer and catalogue sections, store story, services, draw and visit. |

Place theme, page view, promotion visibility, event preview and draw style inside the header's three-dot settings. Use oxblood for the invitation and draw, rose for the proof spread, blush paper for the catalogue, Gloock for headlines and Hanken Grotesk for controls. Prioritize real showroom photos and approved campaign terms when the store supplies them.

The engagement sequence uses the supplied solitaire clip. The invitation scrolls through the frames, while the full screen box preview plays the clip. Wheel detents provide feedback during deceleration, and scratch reveals progressively using canvas erasure with a button alternative. Offer terms and receipt status stay distinct from the reveal. The current form only records a preview receipt. Live redemption requires the confirmed field definitions (including what GST and customer number mean for this store), an entry service, staff verification and a one-use coupon issuer.

References used for this rebuild: [Forevermark Mumbai launch coverage](https://indiafashionicon.com/?download_post_pdf=25426#page=1), [CrazyTim wheel interaction](https://github.com/CrazyTim/spin-wheel), and [ScratchCard canvas interaction](https://github.com/Masth0/ScratchCard). Use them for event hierarchy and interaction mechanics.

The notes below record the earlier direction.

A closed graphite-velvet box sits in a pool of warm light. The masthead, Sinnar and opening date read clearly before playback. A thumb scroll lifts the lid; champagne light crosses the hinge and catches the diamond. Reverse scroll closes it. The next spread takes the visitor close enough to see a prong. Four signature pieces, each with Pasand and Put an Enquiry, lead directly into the full collection.

## The invitation in six moments

| Moment | Art direction |
|---|---|
| First paint | “Sinnar, heere dekhne aaiye.” Show the approved first dedicated IGI-certified diamond showroom claim, Digital Invite · 12–13 Dec and Grand Opening · 30 Dec. Full-bleed hero, crisp type, one primary WhatsApp action. Sound starts on tap. |
| Floating controls | Dark frosted glass, a luminous hairline and an unambiguous active segment. Preserve Theme, Collection, Offers, Bharosa, Showroom, ♡ Pasand and WhatsApp Karein from the five classic designs. |
| Proof and product | Turn from graphite velvet to warm paper. Explain the individual diamond's IGI report and gold BIS hallmark/HUID where applicable. Follow with solitaire ring, halo studs, tennis bracelet and mangalsutra from the catalogue. “Poora Collection Dekhein →” switches mode and focuses Collection. |
| Full showroom | Lead with Diamond, then Gold and Silver. Offer pages carry gallery and terms together. Reels, maker's story, Krishna Diamond association, service reach and genuine reviews lead to the showroom. |
| Opening draw | The velvet lid kicks back and throws gold confetti. The metallic wheel winds down under a fixed pointer. A finger uncovers the foil card. The reveal introduces the grand gift; staff verify the invoice before activating a coupon. |
| Closing invitation | Shivaji Chowk, Satpur Lane, Sinnar, Nashik. Directions, phone, WhatsApp, approved social links and Share. Keep Shubham dominant; “Media Partner & Powered by Retobiz” belongs in footer, QR modal and invite end-slate. |

## Material, composition and motion

Use Cormorant Garamond 600 and Manrope 400/600. Stage #100E10, velvet #211B20, paper #FAF3E7, pale foil #FFE8A8, bronze #8B602C. Reserve the brightest reflection for the ring, dock edge and foil. Give the portrait its own crop. At 2560px the stage fills the width while the film plane stops at 1720px and content at 1280px. Preserve all five classic palettes, cutouts and dual-gold gradients. Exact type clamps, entry timings and material rules are in [Phase 2](handoff/03_PHASE_2_TOGGLE_HERO_AND_SPOTLIGHT.md).

Build GSAP ScrollTrigger scrubbing in the first hero pass. Native touch momentum drives the sequence; horizontal drag adds tactile depth while vertical scrolling remains available. Lenis can smooth the desktop wheel clock. Reduced motion shows the finished pose and all actions. Missing frames select video, then a layered moving still. Test the 60Hz target on Android. Check the dates and CTA at both ends of the scrub.

Use single-object collection framing from [Sabyasachi](https://sabyasachi.com/pages/high-jewellery), a workshop close-up inspired by [Cartier](https://365ayearof.cartier.com/en/article/a-year-around-the-world/) and simple hallmark explanations inspired by [Tanishq](https://blog.tanishq.co.in/certified-jewellery-benefits/). Translate [CaratLane offers](https://www.caratlane.com/offers) into full pages and [Voylla's craft storytelling](https://www.voylla.com/pages/about) into short film studies. Adapt the pointer plane in [React Bits Tilted Card](https://reactbits.dev/components/tilted-card) and the edge highlight in [21st.dev Shimmer Button](https://21st.dev/@dillionverma/components/shimmer-button) to the lid and foil.

## Art delivery

The five masters under public/assets/special/ are facet-invite-wide.webp (2:1), facet-invite-portrait.webp (4:5), setting-bench.webp (3:2), diamond-profile.webp (1:1) and draw-velvet-box.webp (4:5). Flow start/end plates are separate production inputs. The [asset manifest](handoff/01_ASSETS_AND_FLOW_PROMPTS.md) gives prompts, exact existing fallbacks and the 60-frame export recipe. Use the approved real showroom footage and copy on 10 Dec.
