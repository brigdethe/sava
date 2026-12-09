# Image optimization

Measured 9 December 2026. Implementation split across image compression, outfit delivery and background delivery subagents, with integration and browser checks by the controller.

| Desktop landing-page payload | Before | After | Reduction |
|---|---:|---:|---:|
| Fresh initial load | 22.87 MB | 3.61 MB | 84.2% |
| Through footer, including all three footer images | — | 4.12 MB | — |
| Six brand clothing images, 960px versions | 11.28 MB | 0.54 MB | 95.3% |

These are response-body bytes at a 1280×720 desktop viewport, with gzip for code/styles. They exclude HTTP headers, browser memory and repeat requests from a warm cache. Before includes the five measured remote images; after serves their optimized versions locally. The full-page measurement was saved before additional menu/mobile checks.

## Changes

- Generated responsive WebP variants with transparent edges and original proportions retained. Original masters remain intact.
- Applied responsive sizes to hero, preloader, brand reel, outfit carousel, holiday/category cards, statues and footer.
- Shared matching hero/story image derivatives; optimized dressing-room backgrounds.
- Deferred hidden menu artwork until the first menu opening, retaining it while closing.
- Optimized bag/cart thumbnails when rendering without changing saved bag records.
- Kept outfit candidates available eagerly because translated/hidden carousel positions must be ready for drag and shuffle.

## Verification

- All generated manifest files exist and decode with their expected dimensions, without upscaling.
- 35 automated tests passed, including responsive fallback, candidate selection and preservation of image-object inputs.
- Production build passed; pre-existing large JavaScript chunk warnings remain.
- Original/optimized contact sheet inspected for fabric detail, colors and edges. Desktop and phone screenshots inspected through the landing page.
- Hero switching, outfit shuffle and audience change, footer cycling and first menu image load checked. No broken loaded images or original PNG downloads observed in the measured landing-page run. Desktop error log was empty.

## Reproduce

Run `python scripts/optimize-images.py`, then `npm run build`. The image script uses the installed Pillow encoder; no browser runtime dependency was added.

Manifest: `src/data/image-derivatives.json`. Local measurement files are in ignored `tmp/landing-after-*-transfer.json`; comparison sheet: `tmp/image-compression-contact-sheet.jpg`.

Originals are preserved, so the deployment folder can contain both masters and derivatives. The savings above describe visitor downloads, not total archive storage.
