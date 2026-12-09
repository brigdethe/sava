# Sava stories, listing loops, and optimization

## Global Constraints
- Preserve all pre-existing user work, page sections, routes, card colors, and the restored footer.
- Keep Satoshi typography, the wine polo, the existing crop top in the upper page, and the original menu loop.
- The story stage is 100vh; desktop alternates shirt left/card right, shirt right/card left, shirt left/card right. Mobile keeps the card stationary, with the shirt moving left/right along its bottom, clear of copy.
- Reuse the upper crop top's scroll-driven spin and cloth physics, not a constant unrelated rotation. Forward and reverse scrolling must work.
- Product-listing lines reuse the exact existing Lusion samples, responsive stroke widths, and blue/aqua gradients; never replace routes with angular invented curves.
- No public deployment, new dependency, invented business policies, broad redesign, or modifications to source asset masters.
- Work only in C:/Users/Bright/.codex/worktrees/sava-stories/Sava. Controller copies reviewed changes back to the live original checkout after verification.

## Task 1: Pinned shirt stories
Implement the approved new home section, replacing the current standalone full-size polo scene. Files principally CropShowcase.jsx, crop-showcase.css, and the minimal SeasonalCrop.jsx extension needed to accept external scroll motion. Add a small pure motion helper/test if needed; avoid unrelated renderer rewrites.

- One 100vh sticky stage inside a longer scroll track (default 400svh), preserving the current entrance over Categories and normal footer after the final story.
- Three states: About Sava (shirt left/card right), Our Services (shirt right/card left), FAQs (shirt left/card right).
- Backgrounds respectively: existing outfit-dressing-room.webp (phone variant available), sava-neutral-boutique-display.webp from hero, sava-mannequin-dress-display.webp. These approved local photos exist under public/assets/final. Wipe incoming images upward from the bottom as in CMC; don't slide whole background photos.
- Reduce wine polo box to roughly 43% width/65% viewport height on desktop. Large readable editorial card on opposite half, below the fixed nav. Move between sides smoothly and fade the card during crossing so garment and readable text don't collide. Hold each story for reading.
- Match upper crop top motion using the existing transitSpin helper in src/lib/thread-checkpoints.js and CropRenderer cloth movement driven by garment travel. Reuse one viewer; preserve drag/keyboard turning. Remove autoSpin from this scene. Shared SeasonalCrop default behavior elsewhere must remain unchanged.
- Mobile: 100vh stage, fixed readable card inset below nav, smaller polo in the card's bottom area. Shirt moves left -> right -> left and spins during transitions. Reserve the whole bottom travel area; never overlap FAQ text/actions. At short heights allow card copy to scroll without trapping the main page or clipping controls.
- Content: About uses 'Good clothes. Your own way. The Sava way.' and brief everyday/standout pieces description. Services describes browse collections, build looks, save favorites; link to existing local shopping/outfit destinations. FAQ uses actual supported features (audiences, variant selection, saving favorites/bag); no shipping/returns/checkout promises. Native details/summary answers are acceptable, min 44px touch targets.
- Inactive stories inert and hidden from assistive tech. Reduced motion removes pin/travel, reveals all stories in normal readable flow, no continuous animation; show each corresponding photo and only one shirt viewer.
- Unit-test nontrivial motion boundaries/reversal if helper is introduced (Node --test conventions). Run focused tests, then build and existing Node test suite once. Commit only this task. Controller performs real browser visual checks after your report.
- Report task implementation, test commands/results, changes, concerns, and commit to task-1-report.md in this plan's SDD workspace. Do not spawn subagents.

## Task 2: Repeating listing loops
After Task 1 is reviewed, extend decorative scroll loops to ProductListing.jsx. Reuse existing ScrollBursts/loopGradient logic by extracting a reusable renderer/geometry helper where useful; keep home appearance identical. Avoid cloning the entire home scroll implementation.

- Add a pointer-transparent isolated background layer for the rendered listing grid, behind all cards/text/photos/controls while preserving card fills. Exclude ProductDetail, empty results, and discovery page.
- Reuse original reel curve with alternating horizontal mirror direction, identical responsive width clamp(38px,3.8vw,62px) desktop and clamp(22px,6vw,34px) phone, and alternate #2a38ee -> #5a90ff and #1285dc -> #94fffb along-path gradients.
- Calculate count from grid height and loop spacing (about one loop per viewport of content), not fixed product count or an arbitrary 20 cap. Long listings must naturally allow 10/20+ loops, short listings only need enough for their content. Scale curve uniformly as home does; clip decorative overflow to grid.
- Each loop reveals when nearby content enters view, retracts on reverse scroll, and is fully static in reduced motion. Recompute bounds after filtering, search, density changes, images/layout settling and resize. Avoid idle RAF and updating/mounting all expensive path chunks for distant loops; use visibility windowing or observation.
- Keep filter/dialog/navigation/wishlist/bag/product interactions functional and all original card/promo colors unchanged. No background color redesign.
- Test count/coverage, mirrored route reuse, filter/resize behavior in meaningful pure helpers where needed, then build and relevant Node suite. Commit this task only; controller performs real desktop/mobile checks.
- Write task-2-report.md in SDD workspace, with tests and concerns. Do not spawn subagents.

## Task 3: Evidence-backed optimization fixes
After both features pass task reviews and browser verification, the controller dispatches a read-only audit on GPT-6 Astra (gpt-6-astra, high reasoning, clean fork), then a fresh implementer handles the supported findings.

- Audit image delivery, initial JS bundles and loading, scroll handler work, repeated SVG rendering, 3D resources/lifecycle. Establish actual evidence/measurements before choosing changes.
- Controller adjudicates findings against user scope; record accepted fixes in the task brief before dispatching implementer. Avoid speculative framework migrations, broad CSS refactors, image/art changes or interaction changes.
- Implement supported fixes preserving appearance, interactions, defaults and accessibility. Measure relevant before/after quantities and report actual changes without claiming unmeasured FPS/Core Web Vitals.
- Run appropriate focused tests and production build; commit only optimization changes and write task-3-report.md. Do not spawn subagents.

## Final acceptance
- Desktop and phone screenshots of About, Services, FAQs, Categories entrance and footer exit; forward/reverse/intermediate/fast/repeated movement, short viewport, loading, keyboard and reduced motion.
- Listing screenshots and interactions on short/long/empty collections, filtering, column changes, product detail, wishlist, bag. Check z-index, no horizontal overflow, routes unchanged, stroke widths/colors, reveal/retract, count scales.
- Fresh production build, relevant tests, no new console errors. Final broad independent review of all implementation commits; fix supported defects before copying only reviewed task changes into original live checkout.
- Original live checkout currently has many pre-existing dirty/untracked files; never overwrite concurrent changes blindly. Compare against isolated baseline, then transfer only our deltas and verify localhost:5175.
