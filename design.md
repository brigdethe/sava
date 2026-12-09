# SavaKlodin design conventions

Status: approved baseline; experimentation is closed. Apply these conventions to future edits. Change an established visual choice only when requested.

## Direction and identity

- A high-end boutique showcase: restrained, garment-led, airy, and visually quiet.
- Visible brand: **SavaKlodin**, with this capitalization. Use **Sava** for the four-block preloader.
- The navigation wordmark is text. Keep it smaller than the original short template logo so the longer name fits comfortably.
- Preserve generous negative space and the central outfit as the main focus.

## Color and background

- Use one constant hero background; never cycle colors with the outfit.
- The outfit builder uses the restored constant pale green background (`#def7c5`). The editorial hero uses its original photographic backgrounds.
- Controls: white `#fff`; text `#1a1a1a`; buttons have no outlines.
- Selected Women/Men option: near-black `#080a10` with white text.
- Hover fill: subtle gray `#f1f1f1`.
- Background lettering is black and always spells **SavaKlodin**. It is atmospheric, deliberately difficult to read.
- Keep the lettering oversized, centered, and cropped at both edges on small screens. Do not shrink it just to show the entire word.
- Current lettering treatment: active opacity `0.18`, blur `14px`, inactive blur `24px`, and soft `0 0 24px rgba(0,0,0,0.2)` text shadow.

## Typography

- Use bundled local fonts. Base stack: Satoshi, Inter, sans-serif.
- Controls use Inter at `16px`, regular weight `400`, normal letter spacing.
- Use tabular numerals for prices.
- Keep labels brief: **Shuffle**, **Women**, **Men**, **Add outfit**.

## Buttons and price tags

- Use the compact white ECOM-inspired pill style.
- Button border: none; radius: `100px`.
- The reduced-radius experiment was rejected. Preserve rounded pills.
- Standard hero control height: `36px`; text-button padding: `8px 12px`.
- Standard cart-icon control: `36px` square, `8px` padding.
- Shadow is faint: `0 1px 2px rgba(0,0,0,0.05)`.
- Hover transitions: background and color over `0.2s`.
- Price tags have **no border**. Keep them separate from the adjacent cart button, with a `6px` gap.
- Standard price-tag padding: `8px 10px`.
- On screens below `640px`, price tags and cart buttons are `32px` high. Price text is `12px`, price padding `7px 9px`, cart icons `16px`.
- Product action icons depict a shopping **cart**, not a shopping bag. Give icon-only buttons descriptive accessible names.
- Preserve visible keyboard focus indicators.

## Outfit composition and actions

- Arrange the selected top, bottom, and shoes vertically at center. Surrounding garments remain secondary, with the existing depth and blur treatment.
- Product controls contain only a price tag and a separate cart-icon button. Hide product names visually; retain names in accessible labels and cart contents.
- Position controls close to their corresponding selected garment. Mobile controls should not be pinned far away at the viewport edge.
- Each product cart button adds that individual selected item.
- Center the outfit total directly beneath the shoes, followed by a labeled **Add outfit** button on the next line, on every screen size.
- Add outfit adds the selected top, bottom, and shoes together.

## Responsive layout and navigation

- The mobile hero fits the visible viewport, including its actions. Use dynamic viewport height and safe-area spacing.
- Scale garments down substantially on mobile to preserve breathing room; current mobile garment scale is `0.72`.
- Mobile bottom controls: Shuffle on the left, Women/Men on the right.
- Keep the expanded mobile navigation above every garment and hero overlay.
- Preserve the floating navigation and responsive text wordmark.
- Layout breakpoints currently differ by function: garment controls below `640px`, navigation/mobile viewport rules at `809px` and below. Preserve their intended behavior when changing either.

## Motion and interaction

- Keep the four-block Sava preloader, initial garment entrance, drag physics, manual shuffle, and Women/Men switching.
- Automatic outfit switching is disabled (`autoShuffle: 0`).
- Do not reintroduce automatic hero color changes.
- Keep product tags synchronized with their garment and its entrance/settled state.
- Preserve existing reduced-motion support and keyboard access.

## Currency and cart

- Display Ghana cedis using only the symbol **₵**, directly before the amount. Do not add GH, GHS, or euro symbols.
- Existing amounts are displayed as cedis; no exchange-rate conversion is applied.
- Use the same currency convention for product tags, outfit totals, cart lines, and subtotal.
- The cart persists locally in the browser. Checkout remains unconfigured.

## Implementation boundaries

- Ordinary React and Vite, with locally bundled images and fonts. Preserve the absence of Framer runtime dependencies.
- Scope: preloader, editorial hero, Seasonal Drop, outfit swap, Shop by Categories, navigation, and local cart interactions.
- Keep navigation local; do not restore outgoing template links.
- No temporary color controller or tuning overlay in the approved design.
- Keep source attribution and asset/font credits.
- Shared styling lives in `src/styles.css`; hero positioning and motion in `src/components/OutfitHero.jsx`; products and currency in `src/data/hero.js`; brand/background in `src/App.jsx`; cart in `src/components/Bag.jsx`.

## Working convention

- Make focused changes and brief, relevant checks. Avoid long unsolicited verification passes.
- Preserve this baseline unless a new request overrides it; update this document when a design decision changes.

## Editorial landing hero

- The ECOM photographic hero precedes the outfit builder. Preserve all three original headings, descriptions, background images, and matching Popular product cards.
- Use local Satoshi/Inter fonts and SavaKlodin navigation. All six image assets are stored in `public/assets/ecom`.
- Hero height is 96% of the viewport on all screen sizes (`96vh` / `96svh`). Round only the bottom corners with a 32px radius. No minimum height that exceeds the viewport.
- Slides advance every 10 seconds, crossfading over 400ms with `cubic-bezier(.44,0,.56,1)`. Initial text reveal begins after the Sava preloader finishes.
- Retain centered progress indicators, manual slide selection, and swipe/keyboard navigation. Reduced-motion mode disables automatic rotation.
- Headline size: 80px desktop, 64px tablet, 44px mobile. Supporting text: 24px desktop, 16px mobile.
- Desktop content max-width is 1360px with `80px 50px 40px` padding; mobile padding is `60px 20px 24px`.
- Popular product cards sit at bottom right on desktop and are hidden on mobile, matching the reference.
- Shop Now and product-card links lead locally to `#outfits`. The editorial hero uses `#hero`; the outfit builder uses `#outfits`.
- Implement with React/CSS only. Do not import or run Framer code.

## Shop sections and page order

- Page order: editorial hero, Seasonal Drop, outfit swap, then Shop by Categories.
- Use the ECOM section compositions and original images for now. AI-model development is paused; the generated candidates are not mounted on the site.
- Seasonal Drop: large campaign image on the left, four product cards in a two-by-two grid on the right. Mobile stacks the campaign above the two-column product grid.
- Keep the product names, red discount badges, crossed-out original prices, favorite hearts, color swatches, and alternate hover images. Currency remains the cedi symbol only.
- Product cards open a local preview with color selection and Add to cart. Favorites persist locally; no external product pages or checkout service are connected.
- Categories: tall Men card on the left, Women and Kids stacked on the right. Mobile stacks all three cards. Pale gray backgrounds, 12px corners, black pill actions, original cutout photography.
- Preserve category labels and headlines. Men/Women actions open the corresponding outfit audience; Kids leads to the seasonal kids products.
- Section containers use a 1360px maximum width and 84px vertical padding on desktop; mobile uses 68px vertical spacing with 20px side padding. Category heading: 56px desktop, 36px mobile.
- New shop code lives in `src/components/ShopSections.jsx` and `src/data/seasonal.js`; images live in `public/assets/ecom/shop`.

- Seasonal Drop spans the full available viewport width with 32px desktop side padding (24px tablet, 20px mobile). Enlarge its joined campaign/product grid to fill the space; do not add gaps between cards.

- Seasonal Drop uses a shared 24px outer corner radius, clipping the joined campaign and product grid.

- Shop by Categories also spans the full available width with 32px desktop, 24px tablet, and 20px mobile side padding. Category cards use 24px rounded corners.

- Category cards are taller: two 440px rows on desktop (Men spans both), and 560px per card on mobile.

- Category grid outer width and live height match the Seasonal Drop grid at the current viewport. The category heading remains above the grid. Cards divide that height into two desktop rows or three mobile rows.

## Scoop footer

- End the page with the original Scoop dark footer composition: oversized Clash Display newsletter headline, centered copy and email field, lower navigation columns and social icons.
- Preserve the creator's native React fitting-curtain reveal: pistachio left, pink right, 56px open edges on desktop and 16px on small screens, 2.2-second opening, 0.15-second delay. Reduced-motion users see the open state immediately.
- Footer background is `#17140f`; text is `#f7f3ec`; newsletter action uses `#d5e5be`.
- Keep all navigation local. Sava contact, visit, social, and newsletter services remain unconfigured; show honest availability messages rather than template contact details or fake signup success.
- Files: `src/components/Footer.jsx` and `src/components/FittingCurtain.jsx`.

- Footer copy is tailored to SavaKlodin: “Stay in style.” with new arrivals/outfit inspiration messaging, Discover Sava links, and Sava copyright. Footer outer height is exactly one visible viewport (`100vh` / `100dvh`) across screen sizes; compact responsive content fits inside, with internal scrolling available on short screens.

- Desktop footer height is reduced to 70% of the viewport (`70vh` / `70dvh`) above 809px; mobile remains one full viewport.

## Unified typography (current)

- Use locally bundled **Satoshi** throughout: navigation, brand, preloader, hero, outfit controls, product cards, categories, dialogs, cart, and footer. This supersedes earlier Inter/Clash Display font rules.
- Use shared CSS type tokens rather than independent section sizes. Hero headline: 80px desktop / 64px tablet / 44px mobile. Section headings, including footer and Seasonal Drop: 56px / 48px / 36px. Card/dialog headings: 32px desktop / 28px mobile.
- Body and controls: 16px. Supporting text: 14px; captions: 12px. Mobile product information/footer columns use 14px; legal captions use 12px.
- Headings use weight 500, body and controls 400. Keep size variations tied to these roles, rather than the source template's independent scales.

- The outfit-selection section shares the footer’s original fitting-curtain reveal, colors, timing, replay behavior, and reduced-motion handling. The overlay does not intercept garment or control interactions.

- Curtains stay section-anchored and horizontally clipped, but the fabric hem extends 32px below the section (20px on phones), with rounded fabric corners and a soft cast shadow. Section wrappers allow this vertical overlap; curtains never become viewport-fixed overlays.

- Curtain opening has a gentle leading pull, slight bottom lag, modest overshoot, and settling sway. Left and right fabric panels have subtly different timing; reduced-motion mode skips the movement.

- Mobile outfit-selection height uses `100svh` (stable small viewport), rather than `100dvh`, so showing/hiding browser bars does not resize the garments, controls, or curtains.

- Mobile outfit controls are pinned inside the stable section: Shuffle/audience controls 20px from the bottom; outfit summary/action 76px from the bottom. They do not track browser chrome, dynamic safe-area changes, or garment geometry.

- Mobile outfit pills (Shuffle, audience, Add outfit, price tags) share a 36px height, 20px line height, centered inline-flex alignment, and 12px horizontal padding. Cart actions are 36px squares with centered 18px icons. Bottom controls use equal 24px side insets.

- Curtain wrappers use horizontal overflow clipping and visible vertical overflow. Off-screen panels must not increase page width, while the fabric hem remains visible beneath its section.

## Current footer status

Curtains are removed. Footer is unmounted and hidden while a replacement is explored; `src/components/Footer.jsx` is preserved for reference.

- Outfit selection is also temporarily unmounted/hidden; its component and data remain available.

- Accessories banner uses a clean local green background and three separate transparent product cutouts. Promotional copy is real HTML text, including “Starting at ₵4”, “Holiday Deals”, and the local Shop Now link. The banner remains 100svh, with a horizontal desktop composition and stacked mobile composition.

- The campaign now features generated ivory shirt, navy sweatshirt, and burgundy dress cutouts in place of the bag/shoes. Desktop uses a three-column composition; mobile places the tops together above the dress, with expanded section height. Clean green backdrop, editable cedi copy, and cast shadows remain.

- Campaign simplified to the burgundy/red dress alone, centered above the editable promotional copy. Shirt and sweatshirt assets remain saved but are not displayed.

## Finalized image delivery
All approved final images must be stored together in `public/assets/final/`, with descriptive stable filenames, ready for one CDN upload. Keep original resolution. Research previews and rejected candidates stay outside this folder. These first two approved photographs are saved but are not yet wired into the page.
- sava-women-cream-editorial.jpg — Luigi Ritchie, https://unsplash.com/photos/young-black-woman-with-braided-hair-resting-on-rocks-RvZzgDOf4K0
- sava-men-tailored-suits.jpg — Ochi Ojie, https://unsplash.com/photos/two-men-in-suits-pose-for-a-photo-50EQgND9aOo
License: Unsplash License https://unsplash.com/license
Record credits in docs/asset-credits.md rather than adding non-image files to the CDN image folder.

- Optimized delivery images belong in public/assets/final/; preserve full-resolution masters separately in source-assets/approved-originals/. Approved photographs now use WebP at up to 2400px tall.

## Shop page conventions — approved December 7, 2026

- Keep the shopping experience dense and easy to scan: Satoshi, compact regular-weight text, tight row spacing and small gaps. Do not reuse the landing page's oversized typography here.
- Preserve the shared top category strip and header controls. Shop department tabs and a compact outlined search field sit directly below, without excessive top spacing (current shop padding-top: 78px desktop, 68px mobile).
- Category browsing uses a narrow list on the left and a vertical image marquee on the right. No redundant side Shop label and no upper image-tile strip.
- Desktop marquee: two columns, four visible rows, moving in opposite directions. Mobile: one slim fixed 64px column with a 12px gap from the list.
- Marquee images have straight edges, without rounded corners or alternating arches. Use editorial imagery from the hero and Shop by Categories, not seasonal mannequin product images.
- Keep category rows compact and preserve readable text and clear chevrons. Reduced-motion preference disables marquee movement.
- Avoid excess space after the list: no minimum shop-page height; bottom padding 20px desktop, 12px mobile. Footer should follow closely.
- Page and mobile browser theme backgrounds are white. Keep the light color scheme to avoid a cream status-bar mismatch.
- Current hash entry: #shop; shirt navigation icons open this page. Category selection and search show product listings within the shop experience.

- Product grid typography uses locally bundled Inter instead of Satoshi: compact 11–12px listing names, 12px prices, tight line-height and modest negative tracking. Keep Satoshi for navigation and editorial areas. Product cards use tight vertical spacing.

## Story path profiles

- Approved path and checkpoint defaults live in `src/data/thread-paths.json`.
- Phone: viewport up to 809px; laptop: 810–1439px; large desktop: 1440px and above.
- Select by browser viewport width, not physical screen resolution. Resize across a breakpoint loads that profile.
- Each profile has independent browser edits, checkpoint positions, project save metadata, and JSON exports. Do not overwrite one profile with another.


### Garment tags
- All tag lettering uses Satoshi bold (700), including prices, promotions, and audience tags.
- Men/Women controls are opposing garment tags: pink for Women, blue for Men. Keep these tags straight, with no rotation or underlining. Indicate selection through full color/opacity; mute the unselected tag.
- Carousel price tags use deep orange (#f65b16) and black (#111) text on mobile. Mouse users see a fluid trailing orange price tag beside the default cursor, with no white fallback tags.

- Reuse the checkpoint 50% off tag component (`sava-tag`) for every tag: rounded 5px/12px corners, inline 4px black dot, 9px 13px padding, Satoshi Bold 13px, tight tracking. Do not substitute clipped ticket silhouettes or separate tag designs. Colors may change; audience tags remain unrotated.

- Keep side garments sharp in the outfit carousel. Use perspective, scale and opacity for depth, without blur. The scroll crop must match its live slot scale and angle when docking; carousel selection must not move the story checkpoint.

## Categories after the holiday edit

- On desktop (810px and above), use a 45/55 split with the animated DR statue on the left and all three category cards stacked in equal 300–340px rows on the right. Size the DR image from the combined card-stack height, including gaps, so its visible silhouette fits that height. The DR statue reuses the Christmas slide-and-tilt entrance mirrored from the left, without parallax. Reserve clearance beneath the heading.
- On phones, stack the three cards in equal 300px rows. Keep text and Shop Now buttons clear of the model imagery; maintain readable crops and matching padding.
- Keep the large lowercase, two-line “shop by categories” heading and the existing Christmas image boundary/spacing.
- Card actions open the matching Men, Women and Unisex departments. The DR statue mounts only on desktop; phone layouts keep the three stacked cards without the statue. The category-pill experiment remains inactive; preserve its source and saved pose files for possible reuse.
- Anchor the Christmas statue to the holiday section's actual bottom, independently of the following section's height. Preserve its saved responsive position and scroll entrance when adding content below it.
