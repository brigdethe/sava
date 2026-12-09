# Astra microinteraction tracker

Updated: 9 December 2026. Implementer: **GPT-6 Astra**.

This is the working record of the changes Astra made. Implementation and browser verification are tracked separately. Existing interactions are listed only when Astra changed their feedback.

| # | Interaction | Area | What changed | Implementation | Browser check |
|---|---|---|---|---|---|
| 1 | Keyboard focus | Shop, cart, menu, holiday controls | Visible 2px focus outline restores orientation where existing CSS suppressed it | Done | Verified: shop/menu; cart sampled |
| 2 | Search focus | Shop and listing search | Focus outlines the whole search field rather than just the input | Done | Verified: whole-field 2px focus outline |
| 3 | Photo-link focus | Listing product images | Focus outline sits inside the photo edge so clipping does not hide it | Done | Verified: 2px outline at -4px offset |
| 4 | Dark-dialog focus | Filter dialog inputs and close button | Light focus outlines contrast with the dark dialog; range thumbs retain their existing focus ring | Done | Verified: close outline and range focus |
| 5 | Press feedback | Hearts, swatches, chips, density/filter controls, cart controls, product sizes | Restrained 0.96 scale on press; 70ms press transition; disabled controls excluded | Done | CSS reviewed; press timing pending |
| 6 | State transitions | The same selection and utility controls | Color, fill, border and opacity ease over 180ms; spatial easing uses a consistent curve | Done | Verified: 180ms computed transitions |
| 7 | Wishlist hover | Holiday and listing hearts | Subtle circular background and 1.08 icon scale on mouse hover | Done | Verified: hover fill and 1.08 scale |
| 8 | Wishlist selection | Holiday and listing hearts | Removes the previous elastic pop; keeps the selected heart fill | Done | Verified: selected fill, no elastic animation |
| 9 | Swatch hover/press | Product color choices | Gentle 1.12 hover scale and 0.96 press scale | Done | Verified: selection; hover CSS reviewed |
| 10 | Swatch hit area | Product color choices | Invisible vertical target extends to 28px without widening dense card layouts | Done | Verified: 28px computed target |
| 11 | Unselected-option hover | Listing category chips and density choices | Subtle background highlights an available option without replacing the selected state | Done | CSS reviewed |
| 12 | Filter-option hover | Filter chips | Brighter border and faint fill on unselected options in the dark sheet | Done | CSS reviewed |
| 13 | Utility-action hover | Listing filter action and cart item-removal action | Opacity eases to 0.6 on hover | Done | CSS reviewed |
| 14 | Submenu back affordance | Expanded navigation | Back arrow shifts 3px left; label and hit area stay still | Done | CSS reviewed |
| 15 | Category affordance | Shop category list | Chevron shifts 3px right on hover without moving the label | Done | CSS reviewed |
| 16 | Bottom-navigation feedback | Mobile bottom navigation icons | Icons compress to 0.9 on press; hover-capable pointers get a 2px lift | Done | CSS reviewed; phone check pending |
| 17 | Disclosure indicator | Filter groups and product-detail accordions | Plus rotates into a close mark while preserving native disclosure behavior | Done | Verified: filter rotation; product CSS reviewed |
| 18 | Promo-input focus | Cart promo field | Visible focus outline with a 2px offset | Done | Verified: 2px input focus outline |
| 19 | Quantity controls | Cart stepper | Circular targets at least 24px; subtle hover feedback; disabled controls keep a neutral cursor | Done | Verified: stepper controls, 24px targets, neutral disabled cursor |
| 20 | Quantity/price stability | Cart quantity and item price | Tabular numerals reduce visual shifting when values change | Done | Verified: tabular numerals |
| 21 | Reduced-motion behavior | All newly polished controls | Disables the added transitions and spatial hover/press movement | Done | Verified: emulated reduced motion removes added transitions and transforms |
| 22 | Touch behavior | All added hover effects | Hover styling requires a fine, hover-capable pointer; touch keeps press feedback | Done | CSS reviewed: fine-pointer hover guard |
| 23 | Add outfit confirmation | Outfit builder | Stable-width check + Added confirmation for 1.8s; repeat-safe timer; polite success/error announcement after bag persistence check | Done | Verified: unchanged 124.375px width, reset, repeat announcement; two clicks added two of each selected piece in an isolated bag |
| 24 | Scroll-aware navbar | Shared navigation | Hide after 24px downward travel, show after 10px upward; top 80px and open menu stay visible; keyboard/route reset preserves access | Done | Verified desktop/mobile down/up, route reset, open menu; 3 direction tests passed |
| 25 | Circular mobile navbar icons | Mobile header, menu bubble and menu bar | Square border boxes, 50% radius, centered icons; header 44px, menu bubble 48px, open-menu controls 56px | Done | Verified at 320px/390px: 44px header, 48px bubble, 56px menu controls; circular and no horizontal overflow |
| 26 | Story FAQ accordion | Shirt-story FAQs | Mounted answer panels ease over 320ms; one answer open at a time; keyboard/ARIA controls and reduced-motion support | Done | Verified desktop/mobile opening and closing, repeated toggle, keyboard; measured 0→72.89px and 72.89→0px through intermediate heights; reduced-motion instant |
| 27 | Polo story colors | Shirt-story transitions | Wine About → ivory Services → muted blue FAQs; linear-light blend uses shared eased crossing progress; existing material updates without viewer reconstruction | Done | Desktop/phone hold colors and transit sampled; reverse scroll checked; color/material identity tests passed |

## Verification log

| Check | Result |
|---|---|
| Production build after final changes | Passed; existing large-chunk warnings remain |
| Automated regression tests | 31 passed, including story motion, color blending, material identity and navbar direction |
| Implementation review | Scoped CSS plus local outfit confirmation state and event-driven navbar visibility; no dependencies or continuous animation added |
| Desktop interaction checks | Shop/menu focus, filter controls, hearts, swatches and cart feedback sampled; no console errors |
| Phone interaction checks | Navbar circles measured at 320px and 390px; downward/upward visibility checked |
| Keyboard and reduced-motion checks | Shop/menu/cart focus sampled; added control motion disabled in reduced-motion fixture |

## Files and boundaries

- [Interaction styles](../src/microinteractions.css)
- [Stylesheet import](../src/main.jsx)
- [Story cards and FAQ](../src/components/CropShowcase.jsx)
- [Story styles](../src/components/crop-showcase.css)
- [Polo color interpolation](../src/lib/crop-story-color.js)
- [Mobile navigation](../src/components/nav-scroll.css)
- [Astra's implementation report](../tmp/astra-microinteractions-report.md)
- Preserved: layouts, artwork, existing animated shop pills, wordmark behavior, garment physics, and scroll paths. Polo story colors are changing at Brightâ€™s request.
- Limitation: the swatch target extension improves vertical reach; horizontal spacing in dense grids is unchanged. The 24px cart targets are not being described as 44px touch targets.

The shirt-story snapping fix is separate from Astra's microinteraction work: it smooths one shared scroll cursor for the shirt, background wipes and card content. Its 25-test run passed, including new jump, frame-rate and reversal regressions; desktop and phone movement were checked.

## Latest requested content and layout changes

| Change | Result | Verification |
|---|---|---|
| Fill story cards | Expanded About, three service descriptions and six practical FAQs | Desktop and 320px/390px phone cards inspected; long content remains scrollable |
| Actual Services | Selling, Buying and Shipping bullets; removed Build an outfit link and its handler | Source and Services cards checked |
| Independent mobile shirt | Removed shared full-height cream surface and all shirt-space reservation; card ends at content or viewport height; shirt stays on its separate moving track and may overlap content as requested | Mobile card has normal 16.875px bottom padding; natural FAQ card boundary inspected at 320px |
| Remove listing fades | Removed per-card reveal observer and mobile opacity/blur/translate entrance rules | Desktop and phone cards: opacity 1, filter none, transform none; phone first and last cards have 0s transitions |
