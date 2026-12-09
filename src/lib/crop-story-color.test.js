import assert from "node:assert/strict";
import test from "node:test";
import { Color } from "three";
import { getStoryMotion } from "./crop-story-motion.js";
import { getStoryColor, STORY_COLORS } from "./crop-story-color.js";
import { createGarmentColorUpdater } from "./garments/cropMaterialColor.js";

test("each reading hold has its assigned garment color", () => {
  for (const [progress, index] of [[0, 0], [.21, 0], [.36, 1], [.63, 1], [.78, 2], [1, 2]]) {
    assert.equal(getStoryColor(getStoryMotion(progress)), STORY_COLORS[index]);
  }
});
test("both crossing colors match Three linear-light interpolation and reverse exactly", () => {
  const samples = [.215, .25, .285, .32, .355, .635, .67, .705, .74, .775];
  const forward = samples.map(progress => {
    const motion = getStoryMotion(progress), leg = progress < .5 ? 0 : 1;
    const expected = new Color(STORY_COLORS[leg]).lerp(new Color(STORY_COLORS[leg + 1]), motion.reveals[leg + 1]);
    assert.equal(getStoryColor(motion), `#${expected.getHexString()}`);
    return getStoryColor(motion);
  });
  assert.deepEqual([...samples].reverse().map(value => getStoryColor(getStoryMotion(value))).reverse(), forward);
});
test("material updates preserve objects and buttons, and absent color restores crop defaults", () => {
  const body = { color: new Color(0x21d4ce) };
  const trim = { color: new Color(0xfff9ee) };
  const buttons = { color: new Color(0x334455) };
  const originalBodyColor = body.color;
  const update = createGarmentColorUpdater([
    { name: "body", material: body, defaultColor: 0x21d4ce },
    { name: "collar", material: trim, defaultColor: 0xfff9ee },
    { name: "buttons", material: buttons, defaultColor: 0 },
  ]);
  for (const progress of [.2, .25, .3, .5, .7, .9, .7, .3]) {
    const color = getStoryColor(getStoryMotion(progress));
    update(color);
    assert.equal(body.color, originalBodyColor);
    assert.equal(body.color.getHexString(), color.slice(1));
    assert.equal(trim.color.getHexString(), color.slice(1));
    assert.equal(buttons.color.getHexString(), "334455");
  }
  update(undefined);
  assert.equal(body.color.getHexString(), "21d4ce");
  assert.equal(trim.color.getHexString(), "fff9ee");
});
