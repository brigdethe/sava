# SavaKlodin design conventions

Status: approved baseline; experimentation is closed. Apply these conventions to future edits. Change an established visual choice only when requested.

## Direction and identity

- A high-end boutique showcase: restrained, garment-led, airy, and visually quiet.
- Visible brand: **SavaKlodin**, with this capitalization. Use **Sava** for the four-block preloader.
- The navigation wordmark is text. Keep it smaller than the original short template logo so the longer name fits comfortably.
- Preserve generous negative space and the central outfit as the main focus.

## Color and background

- Use one constant hero background; never cycle colors with the outfit.
- Current source configuration: pale green `#def7c5` in `src/App.jsx`.
- Controls: white `#fff`; text `#1a1a1a`; button outlines black `#000`.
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
- Button border: `1px solid #000`; radius: `100px`.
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
- Scope: preloader, hero, navigation, and local cart interactions.
- Keep navigation local; do not restore outgoing template links.
- No temporary color controller or tuning overlay in the approved design.
- Keep source attribution and asset/font credits.
- Shared styling lives in `src/styles.css`; hero positioning and motion in `src/components/OutfitHero.jsx`; products and currency in `src/data/hero.js`; brand/background in `src/App.jsx`; cart in `src/components/Bag.jsx`.

## Working convention

- Make focused changes and brief, relevant checks. Avoid long unsolicited verification passes.
- Preserve this baseline unless a new request overrides it; update this document when a design decision changes.
