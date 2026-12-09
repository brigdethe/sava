const clamp = value => Math.max(0, Math.min(1, value));

export const reelLoopPalettes = [["#2a38ee", "#5a90ff"], ["#1285dc", "#94fffb"]];

export function reelLoopPoints(curve, { anchorX, top, scale, flipped }) {
  // One scale preserves the original sampled curve on both axes.
  return curve.points.map(([x, y]) => [flipped ? anchorX - x * scale : anchorX + x * scale, top + y * scale]);
}

export function reelLoopShape(curve, positioning, colors) {
  const points = reelLoopPoints(curve, positioning);
  return {
    d: points.map((point, index) => `${index ? "L" : "M"} ${point.join(" ")}`).join(" "),
    chunks: gradientChunks(points, curve.progress, colors),
  };
}

function hsv(hex) {
  const [r, g, b] = hex.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min;
  let hue = 0;
  if (range) {
    hue = max === r ? (g - b) / range : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
    hue = ((hue / 6) % 1 + 1) % 1;
  }
  return [hue, max ? range / max : 0, max];
}

// Match Lusion's shortest-hue blend and smoothed HSV-to-RGB shader conversion.
// The input is the original ribbon progress, independently of scroll reveal.
export function gradientColor(from, to, position) {
  const a = hsv(from), b = hsv(to);
  let turn = b[0] - a[0];
  if (turn > .5) turn -= 1;
  if (turn < -.5) turn += 1;
  const t = 1 - (1 - clamp(position)) ** 2;
  const h = ((a[0] + turn * t) % 1 + 1) % 1;
  const s = a[1] + (b[1] - a[1]) * t;
  const v = a[2] + (b[2] - a[2]) * t;
  const rgb = [0, 4, 2].map(offset => {
    const triangle = clamp(Math.abs((h * 6 + offset) % 6 - 3) - 1);
    const smooth = triangle * triangle * (3 - 2 * triangle);
    return Math.round(255 * v * (1 - s + smooth * s)).toString(16).padStart(2, "0");
  });
  return `#${rgb.join("")}`;
}

export function gradientChunks(points, progress, colors) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const length = distances.at(-1);
  const chunks = [];
  for (let first = 0; first < points.length - 1; first += 8) {
    // One shared sample hides antialias seams without adding round-cap beads.
    const start = first ? first - 1 : 0;
    const end = Math.min(first + 8, points.length - 1);
    const indices = Array.from({ length: end - start + 1 }, (_, index) => start + index);
    chunks.push({
      indices,
      revealStart: distances[start] / length,
      revealEnd: distances[end] / length,
      start: points[start], end: points[end],
      d: indices.map((index, i) => `${i ? "L" : "M"} ${points[index].join(" ")}`).join(" "),
      colors: [0, .5, 1].map(t => gradientColor(colors[0], colors[1], progress[start] + (progress[end] - progress[start]) * t)),
      cap: first === 0 || end === points.length - 1 ? "round" : "butt",
    });
  }
  return chunks;
}

export function ovalSamples(box) {
  const cx = box.x + box.width / 2, cy = box.y + box.height * .53;
  const rx = box.width / 2 + 16, ry = Math.max(16, box.height / 2 - 4), k = .5522847498;
  const quarters = [
    [[cx + rx, cy], [cx + rx, cy + ry * k], [cx + rx * k, cy + ry], [cx, cy + ry]],
    [[cx, cy + ry], [cx - rx * k, cy + ry], [cx - rx, cy + ry * k], [cx - rx, cy]],
    [[cx - rx, cy], [cx - rx, cy - ry * k], [cx - rx * k, cy - ry], [cx, cy - ry]],
    [[cx, cy - ry], [cx + rx * k, cy - ry], [cx + rx, cy - ry * k], [cx + rx, cy]],
  ];
  const points = [quarters[0][0]];
  quarters.forEach(control => {
    for (let i = 1; i <= 20; i++) {
      const t = i / 20, u = 1 - t;
      points.push([0, 1].map(axis => u ** 3 * control[0][axis] + 3 * u * u * t * control[1][axis] + 3 * u * t * t * control[2][axis] + t ** 3 * control[3][axis]));
    }
  });
  return points;
}
