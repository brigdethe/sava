import assert from "node:assert/strict";
import test from "node:test";
import { advanceStoryProgress, getStoryMotion } from "./crop-story-motion.js";

test("a wheel jump advances through the crossing instead of teleporting to its target", () => {
  const start = .2166, target = .2833;
  const next = advanceStoryProgress(start, target, 1000 / 60);
  assert.ok(next > start && next < target);
  const before = getStoryMotion(start), eased = getStoryMotion(next), jumped = getStoryMotion(target);
  assert.ok(eased.position - before.position < (jumped.position - before.position) / 4);
  assert.ok(eased.rotation - before.rotation < jumped.rotation - before.rotation);
});

test("story smoothing follows elapsed time equally at 60Hz and 120Hz", () => {
  const step = (frames, elapsed) => {
    let value = .22;
    for (let i = 0; i < frames; i++) value = advanceStoryProgress(value, .34, elapsed);
    return value;
  };
  assert.ok(Math.abs(step(12, 1000 / 60) - step(24, 1000 / 120)) < 1e-10);
});

test("an interrupted crossing reverses without overshoot and comes fully to rest", () => {
  let value = advanceStoryProgress(.22, .35, 1000 / 60);
  const reversed = advanceStoryProgress(value, .21, 1000 / 60);
  assert.ok(reversed > .21 && reversed < value);
  value = reversed;
  for (let i = 0; i < 200; i++) value = advanceStoryProgress(value, .21, 1000 / 60);
  assert.equal(value, .21);
  assert.equal(advanceStoryProgress(null, .7, 1000 / 60), .7);
  assert.equal(advanceStoryProgress(.7, 2, 0), .7);
});

test("the three reading holds place the shirt on alternating sides", () => {
  for (const [progress, story, position, rotation, reveals] of [
    [-1, 0, 0, 0, [1, 0, 0]],
    [.12, 0, 0, 0, [1, 0, 0]],
    [.50, 1, 1, 6 * Math.PI, [1, 1, 0]],
    [.90, 2, 0, 8 * Math.PI, [1, 1, 1]],
    [2, 2, 0, 8 * Math.PI, [1, 1, 1]],
  ]) {
    assert.deepEqual(getStoryMotion(progress), { story, position, rotation, reveals, opacity: 1 });
  }
});

test("both crossings keep the cards out of the shirt's path", () => {
  for (const progress of [.285, .705]) {
    const motion = getStoryMotion(progress);
    assert.equal(motion.story, -1);
    assert.equal(motion.opacity, 0);
    assert.ok(Math.abs(motion.position - .5) < 1e-8);
  }
});

test("incoming photos wipe in sequence and reverse with scroll", () => {
  const samples = [.10, .215, .26, .31, .355, .50, .65, .70, .75, .92];
  const forward = samples.map(getStoryMotion);
  const reverse = [...samples].reverse().map(getStoryMotion);
  assert.deepEqual(reverse.reverse(), forward);
  for (let index = 1; index < forward.length; index += 1) {
    assert.ok(forward[index].rotation >= forward[index - 1].rotation);
    for (let layer = 1; layer <= 2; layer += 1) {
      assert.ok(forward[index].reveals[layer] >= forward[index - 1].reveals[layer]);
    }
  }
  assert.ok(forward[2].reveals[1] > 0 && forward[2].reveals[1] < 1);
  assert.equal(forward[2].reveals[2], 0);
  assert.equal(forward[6].reveals[1], 1);
  assert.ok(forward[6].reveals[2] > 0 && forward[6].reveals[2] < 1);
});

test("story transitions join their reading holds continuously", () => {
  for (const boundary of [.21, .36, .63, .78]) {
    const before = getStoryMotion(boundary - 1e-6);
    const after = getStoryMotion(boundary + 1e-6);
    assert.equal(before.story, after.story);
    assert.ok(Math.abs(before.position - after.position) < 1e-6);
    assert.ok(Math.abs(before.rotation - after.rotation) < 1e-6);
    assert.ok(Math.abs(before.opacity - after.opacity) < 1e-6);
  }
});
