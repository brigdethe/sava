import { transitSpin } from "./thread-checkpoints.js";

const FIRST_CROSSING = [.21, .36];
const SECOND_CROSSING = [.63, .78];
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
const fraction = (value, start, end) => clamp((value - start) / (end - start));

// Wheel/touch events arrive in steps. Ease one shared cursor so travel, spin,
// photo wipes and copy never jump independently or skip a crossing.
export function advanceStoryProgress(current, target, elapsed) {
  target = clamp(target);
  if (current === null) return target;
  const next = current + (target - current) * (1 - Math.exp(-Math.max(0, elapsed) / 180));
  return Math.abs(next - target) < .0001 ? target : next;
}

const holds = [
  { story: 0, position: 0, rotation: 0, reveals: [1, 0, 0], opacity: 1 },
  { story: 1, position: 1, rotation: transitSpin(1, 1, 2), reveals: [1, 1, 0], opacity: 1 },
  { story: 2, position: 0, rotation: transitSpin(2, 1, 2), reveals: [1, 1, 1], opacity: 1 },
];

export function getStoryMotion(progress) {
  if (progress <= FIRST_CROSSING[0]) return holds[0];
  if (progress >= SECOND_CROSSING[1]) return holds[2];
  if (progress >= FIRST_CROSSING[1] && progress <= SECOND_CROSSING[0]) return holds[1];

  const leg = progress < FIRST_CROSSING[1] ? 0 : 1;
  const travel = fraction(progress, ...(leg === 0 ? FIRST_CROSSING : SECOND_CROSSING));
  const wipe = ease(travel);
  const leaving = 1 - ease(fraction(travel, 0, .23));
  const arriving = ease(fraction(travel, .77, 1));

  return {
    story: leaving > 0 ? leg : arriving > 0 ? leg + 1 : -1,
    position: leg === 0 ? wipe : 1 - wipe,
    rotation: transitSpin(leg + travel, 1, 2),
    reveals: leg === 0 ? [1, wipe, 0] : [1, 1, wipe],
    opacity: leaving + arriving,
  };
}
