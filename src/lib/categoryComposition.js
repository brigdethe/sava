export const CATEGORY_PRESENCE = 1.02;
export const CATEGORY_PHONE_PRESENCE = 1.4;
const CATEGORY_CURVE_CENTERS = [0.5, 0.64, 0.72, 0.68, 0.6, 0.52, 0.47, 0.52];

export function categoryCurveX(index, width, canvasWidth) {
  const center =
    CATEGORY_CURVE_CENTERS[index % CATEGORY_CURVE_CENTERS.length] * canvasWidth;
  return Math.max(0, Math.min(canvasWidth - width - 4, center - width / 2));
}

export function transformSilhouette(
  contour,
  { width, height, left, top, scale, angle },
) {
  const radians = (angle * Math.PI) / 180,
    cos = Math.cos(radians),
    sin = Math.sin(radians);
  const transform = (x, y) => {
    const dx = (x - 0.5) * width * scale,
      dy = (y - 0.5) * height * scale;
    return {
      x: left + width / 2 + dx * cos - dy * sin,
      y: top + height / 2 + dx * sin + dy * cos,
    };
  };
  return contour.map(([x0, y0, x1, y1]) => {
    const points = [
      transform(x0, y0),
      transform(x1, y0),
      transform(x0, y1),
      transform(x1, y1),
    ];
    return {
      top: Math.min(...points.map((p) => p.y)),
      bottom: Math.max(...points.map((p) => p.y)),
      right: Math.max(...points.map((p) => p.x)),
    };
  });
}

// Cached at layout time. Alpha bounds avoid reserving the image's empty margins.
export function statueMotionBounds(
  contour,
  geometry,
  entryTilt,
  finalTilt,
  gap = 12,
) {
  let top = Infinity,
    bottom = -Infinity;
  const steps = Math.max(1, Math.ceil(Math.abs(finalTilt - entryTilt)));
  for (let step = 0; step <= steps; step++) {
    const angle = entryTilt + ((finalTilt - entryTilt) * step) / steps;
    for (const band of transformSilhouette(contour, { ...geometry, angle })) {
      top = Math.min(top, band.top);
      bottom = Math.max(bottom, band.bottom);
    }
  }
  const clearance = Math.max(0, gap - top + 2);
  return { clearance, bottom: bottom + clearance + 2 };
}

export function wrapCategoryRow(
  bands,
  { top, height, width, canvasWidth, imageY = 0, gutter = 24 },
) {
  let edge = 0;
  for (const band of bands)
    if (band.bottom + imageY > top && band.top + imageY < top + height)
      edge = Math.max(edge, band.right);
  edge = Math.max(0, edge);
  const available = Math.max(0, canvasWidth - edge - gutter - 4);
  // Typography stays uniform. Tight rows may overlap the cutout's outer edge,
  // rather than quietly shrinking labels such as Women.
  const scale = 1;
  const limit = Math.max(0, canvasWidth - width - 4);
  const x =
    edge > 0
      ? Math.min(
          limit,
          edge + gutter + Math.max(0, available - width * scale) * 0.12,
        )
      : limit * 0.45;
  return { x, scale };
}
