export const STORY_COLORS = ["#72263d", "#e9dfca", "#55758b"];
const toLinear = value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
const toSrgb = value => value <= .0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - .055;

// Reuse the motion's eased photo reveals so color and travel reverse together.
export function getStoryColor(motion) {
  const leg = motion.reveals[2] > 0 ? 1 : 0;
  const amount = motion.reveals[leg + 1];
  const from = STORY_COLORS[leg], to = STORY_COLORS[leg + 1];
  return "#" + [1, 3, 5].map(offset => {
    const start = toLinear(parseInt(from.slice(offset, offset + 2), 16) / 255);
    const end = toLinear(parseInt(to.slice(offset, offset + 2), 16) / 255);
    return Math.round(toSrgb(start + (end - start) * amount) * 255).toString(16).padStart(2, "0");
  }).join("");
}
