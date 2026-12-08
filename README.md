# Sava

A local, code-editable port of the **hero section** from SevenDesign's [Scoop template](https://www.framer.com/marketplace/templates/scoop/).

## Run

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5175. For a production build, run `npm run build`; `npm run preview` serves that build on the same port after the dev server is stopped.

## Edit

| File | Purpose |
| --- | --- |
| `src/data/hero.js` | Product images, names, prices, audiences, palette and original reel settings. |
| `src/components/OutfitHero.jsx` | Original creator's reel physics, drag, shuffle, audience switching and outfit bag action, adapted to ordinary React. |
| `src/components/Bag.jsx` | Browser-local bag trigger, drawer, quantities and subtotal. |
| `src/App.jsx` | Floating navigation and page composition. |
| `src/styles.css` | Navigation, responsive menu and page sizing. |
| `public/assets` and `public/fonts` | Local product cutouts and fonts. |

## Scope and behavior

- Uses React and Vite. There is **no Framer runtime, Framer package, embedded website, iframe, or Framer-hosted asset dependency**.
- Preserves the reel animations, drag, manual shuffle and Women/Men switching. Automatic outfit switching is disabled.
- Includes the four-block Sava preloader, hero, navigation and browser-local cart interactions. Lower landing-page sections are outside this build.
- There are no outgoing links. Navigation and the empty-bag CTA stay on the local hero; catalogue/search pages are outside this build.
- The bag persists in this browser's local storage. Its checkout destination is unset, as in the published template; no real payment, inventory, or order backend is included.
- Approved baseline: SavaKlodin branding, pale green hero, blurred background lettering, compact white controls, individual item cart actions and an Add outfit button below the total. Prices display in Ghana cedis using the cedi symbol.
- Design experimentation is complete; this version is the saved baseline.

Credits, font licenses and the asset manifest are documented in [docs/asset-credits.md](docs/asset-credits.md).

## Editorial hero

The landing page now opens with a local recreation of the ECOM template's three-slide photographic hero. Its original copy and six images are retained with local Sava fonts. Shop Now leads to the existing outfit builder below. The four-block preloader and Sava navigation remain. The new hero fills 96% of the viewport on all screens and has rounded bottom corners. See `design.md` for current conventions.

## Shop sections

Page order: editorial hero, Seasonal Drop, outfit swap, Shop by Categories. The new sections use local ECOM assets and Sava typography. Product swatches and hover images work locally; product previews add selected colors to the existing browser-local cart, and favorites persist in local storage. Category links choose the Men/Women outfit audience or jump to the seasonal kids products. AI model candidates remain saved separately and are not used by these sections.
