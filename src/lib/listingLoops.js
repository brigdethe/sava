const clamp = value => Math.max(0, Math.min(1, value));

export function listingLoopLayout({ width, height, viewportHeight, phone, aspect }) {
  const count = width > 0 && viewportHeight > 0 ? Math.ceil(height / viewportHeight) : 0;
  if (!count) return { count };

  // Spread the slots across the measured grid instead of stranding a trailing
  // loop in a fractional viewport. Leave room between adjacent round caps.
  const pitch = height / count;
  const strokePadding = phone ? 18 : 32;
  const inset = Math.min(strokePadding, pitch * .1);
  const scale = Math.min(width * (phone ? 1.65 : 1.06), (pitch - inset * 2) / aspect);
  const curveHeight = aspect * scale;
  return {
    width, height, viewportHeight, count, pitch, scale, curveHeight, strokePadding,
    offsetY: (pitch - curveHeight) / 2,
    travel: Math.min(phone ? 460 : 820, curveHeight * .85),
  };
}

export function visibleListingLoops(layout, gridTop, reducedMotion = false) {
  const { count, height, viewportHeight, pitch, offsetY, travel } = layout;
  if (!count) return [];

  // Only build/paint strokes in the viewport plus half a viewport either side.
  const buffer = viewportHeight / 2;
  const start = Math.max(0, Math.floor((-gridTop - buffer) / pitch));
  const end = Math.min(count - 1, Math.floor((-gridTop + viewportHeight + buffer) / pitch));
  const revealLine = viewportHeight * .84;
  const bottomAlignedTop = viewportHeight - height;
  const bands = [];
  for (let index = start; index <= end; index++) {
    const top = index * pitch + offsetY;
    // If the page ends with the grid, the last loop still gets a full reveal.
    // Shift only that loop's scroll window earlier when its normal finish is unreachable.
    const earlierFinish = index === count - 1 && bottomAlignedTop > revealLine - top - travel;
    const raw = clamp(earlierFinish
      ? 1 + (bottomAlignedTop - gridTop) / travel
      : (revealLine - gridTop - top) / travel);
    const progress = reducedMotion ? 1 : raw < .5 ? 2 * raw * raw : 1 - 2 * (1 - raw) ** 2;
    bands.push({ index, top, progress, flipped: index % 2 === 0 });
  }
  return bands;
}
