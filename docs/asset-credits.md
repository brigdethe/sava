# Asset credits

- **Scoop by SevenDesign.** The hero outfit cutouts, empty-bag illustration, and bag component come from the published Scoop template. The template is offered under Framer's Limited license. [Template listing](https://www.framer.com/marketplace/templates/scoop/) · [Community Terms](https://www.framer.com/legal/community-terms)
- **Clash Display and Satoshi.** These fonts are distributed by Indian Type Foundry through Fontshare under the ITF Free Font License. [Clash Display](https://www.fontshare.com/fonts/clash-display) · [Satoshi](https://www.fontshare.com/fonts/satoshi) · [Fontshare license](https://www.fontshare.com/licenses/itf-ffl)
- **Inter.** Copyright The Inter Project Authors. The bundled regular web subsets are covered by the SIL Open Font License 1.1 in [`public/fonts/Inter-OFL.txt`](../public/fonts/Inter-OFL.txt). [Inter license](https://github.com/rsms/inter/blob/master/LICENSE.txt)

[`public/asset-manifest.json`](../public/asset-manifest.json) records the published URLs, local paths and SHA-256 hashes for each image and font binary. Local PNGs use the full-resolution original bytes, including transparency. Framer's resized URLs map to the corresponding original local image.

## ECOM editorial hero

Source: https://ecom-template.framer.ai/ (ECOM template, Design by Soyeb). The three hero photographs and their matching Popular category thumbnails are saved locally in `public/assets/ecom`. Original copy and image composition are retained as requested. The slideshow is independently implemented in React/CSS and does not load Framer runtime code.

## ECOM shop sections

Seasonal Drop campaign photography, four products with their color/alternate images, and Men/Women/Kids category cutouts are localized in `public/assets/ecom/shop`. Source: https://ecom-template.framer.ai/ and its publicly served product image assets. The section layouts are recreated in native React/CSS, using local fonts and cart behavior without Framer runtime or Shopify API calls at runtime. Original product names and numeric price amounts are retained, displayed using Sava's cedi convention.

## Scoop footer

The footer composition and fitting-curtain motion originate from SevenDesign’s Scoop template. The creator’s FittingCurtain React implementation is adapted locally with Framer property controls and runtime imports removed. Sava branding and local-only navigation replace template destinations.

## Accessories campaign reference

The Holiday Deals silver-handbag/shoe banner and its mobile image are copied from the user-selected Fashion Nova homepage campaign, served locally in `public/assets/campaigns`. Original promotional text is embedded in these reference images.

## Accra menu photograph
- Asset: public/assets/ecom/accra-skyline.jpg
- Title: Accra Skyline - Ghana
- Creator: Muntaka Chasant (Synth85)
- Source: https://commons.wikimedia.org/wiki/File:Accra_Skyline_-_Ghana.jpg
- License: CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
- Original file retained; displayed using CSS object-fit crop.

## Approved Unsplash photographs
Stored at original resolution in public/assets/final/; not yet substituted in the site.
- sava-women-cream-editorial.jpg — Luigi Ritchie — https://unsplash.com/photos/young-black-woman-with-braided-hair-resting-on-rocks-RvZzgDOf4K0 — 4480×6720
- sava-men-tailored-suits.jpg — Ochi Ojie — https://unsplash.com/photos/two-men-in-suits-pose-for-a-photo-50EQgND9aOo — 3024×4032
Both: Unsplash License https://unsplash.com/license

### Approved photo optimization
CDN-ready copies in public/assets/final/ use WebP quality 85, max height 2400px: women 1600×2400 (255574 bytes), men 1800×2400 (658338 bytes). Full-resolution JPEG originals are preserved outside the CDN folder at source-assets/approved-originals/. License and photographer credits remain as listed above.

## Additional approved Pexels photos
Optimized WebP quality 85, EXIF orientation applied, max edge 2400px; original JPEGs preserved in source-assets/approved-originals/.
- public/assets/final/sava-evening-dress.webp — kehinde solomon o ogunsanya — https://www.pexels.com/photo/woman-in-black-dress-posing-in-studio-26744719/ — 1600×2400, 95246 bytes
- public/assets/final/sava-women-linen-set.webp — Mikhail Nilov — https://www.pexels.com/photo/a-pretty-woman-in-beige-long-sleeves-standing-7624800/ — 1600×2400, 112280 bytes
- public/assets/final/sava-pexels-41068464.webp — supplied by user https://images.pexels.com/photos/41068464/pexels-photo-41068464.jpeg — 1600×2400, 258676 bytes
Pexels License: https://www.pexels.com/license/ . Saved assets only; site image references unchanged.

## Approved mannequin photography
Original JPEGs preserved in source-assets/approved-originals/; optimized WebP quality 85, max edge 2400px in public/assets/final/.
- sava-neutral-boutique-display.webp — Edgars Kisuro — https://www.pexels.com/photo/photo-of-women-s-clothing-1488467/
- sava-mannequin-dress-display.webp — Daniel Maurício Bertoli — https://www.pexels.com/photo/chic-fashion-store-display-with-mannequin-36772528/
License: https://www.pexels.com/license/ . Saved only; no page replacements.

- Approved user-supplied photo: public/assets/final/sava-pexels-40801628.webp — https://images.pexels.com/photos/40801628/pexels-photo-40801628.jpeg — Pexels License https://www.pexels.com/license/ . WebP quality 85, max edge 2400px; original preserved in source-assets/approved-originals/. No page replacement.

- Approved user-supplied photo: public/assets/final/sava-pexels-20668096.webp — https://images.pexels.com/photos/20668096/pexels-photo-20668096.jpeg — WebP quality 85, max edge 2400px; original preserved in source-assets/approved-originals/. No page replacement. Source platform: Pexels; license https://www.pexels.com/license/.

- sava-summer-dress-mannequins.webp — Anton Borzenkov — https://unsplash.com/photos/three-mannequins-display-pink-and-white-summer-dresses-npIebk0esXk — Unsplash License https://unsplash.com/license . Optimized WebP quality 85, max edge 2400px in public/assets/final/; full-resolution JPEG preserved in source-assets/approved-originals/. No page replacement.

## Seasonal crop top

[Polo Shirt](https://sketchfab.com/3d-models/polo-shirt-e3bf919adaf345348921b0671043340b) by [muizgian](https://sketchfab.com/muizgian), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted with procedural crop geometry, optimization, rigging and spring motion from Bright's isolated shirt move/master clone at commit 487c85e. Local license: public/assets/models/shirt-move/license.txt.

## Marquee typeface
Anton by Vernon Adams, served locally as anton-latin.woff2 under the SIL Open Font License. License: public/fonts/anton-OFL.txt. Source: https://fonts.google.com/specimen/Anton

