# Holiday product artwork

The holiday grid now uses isolated garment artwork from the existing Sava campaign assets, replacing the stock-photo trial. The original generated PNGs are in `public/assets/campaigns/components/`; transparent, optimized delivery copies are together in `public/assets/final/holiday-cutout-*.webp`.

Products and sample colors are defined in `src/data/holiday.js`. Alternate swatches apply lightweight CSS color previews to the isolated garment image. Bag records retain the selected color name and image filter, so the cart preview matches the card. These sample color previews should eventually be replaced with the actual inventory's variant photos.

Tile 04 remains the direct entrance to `#shop` on desktop. Mobile hides that tile and uses five equal, taller product tiles in two columns; the section grows naturally rather than squeezing three rows into one viewport.

The earlier Pexels trial downloads remain in `source-assets/holiday-stock/`, with their selected IDs: 28576622, 18984601, 13918752, 11671275, 1082528. They are no longer displayed in the grid. License reference: https://www.pexels.com/license/.
