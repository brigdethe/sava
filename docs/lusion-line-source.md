# Lusion reel line geometry

Source: https://lusion.co/assets/models/lines/line_reel.buf, retrieved December 9, 2026. Attribution: Lusion (https://lusion.co/). No asset license was supplied with this download.

`src/data/lusion-reel-curve.json` contains the original 320 ordered centerline samples, not an approximated replacement curve. The source buffer is a 640-vertex ribbon. Its `CP.xy` pairs coincide at each cross-section; `CP.z` identifies ribbon sides. `position.z` supplies reveal order. Decoding follows `BufItem` and `Line` in the inspected Lusion JavaScript bundle: signed/unsigned packed attributes are unpacked using their header ranges and rounded to Float32.

Coordinates are translated, uniformly scaled by the original x span, and y-inverted for SVG. Preserve the supplied viewBox aspect ratio; do not squash the curve into a short band. Connect the points in order without a smoothing operation that changes their positions. `progress` retains the original reveal values. Original bounds and source SHA-256 are included for reproducibility.

## Along-path color

Verified against `https://lusion.co/_astro/hoisted.CUO_IjfL.js` on December 9, 2026:
`frag$m` blends `color1` to `color0` using the original `position.z` progress,
eased as `1 - (1 - t)^2`, shortest-hue HSV interpolation, and a smoothed HSV-to-RGB
conversion. Color management is disabled in the reference, so these are sRGB
channel calculations. Reel colors are `#2a38ee` to `#5a90ff`; goal colors are
`#1285dc` to `#94fffb`.

The section SVG approximates that color field with short, overlapping gradient
segments under the original full-path reveal mask. Only the four masks animate;
color stays attached to each point during forward and reverse scrolling. The
reference's baked vertex brightness/AO data is not present in our curve JSON and
is not reproduced. Closed title ovals return to their starting tone at the join.
