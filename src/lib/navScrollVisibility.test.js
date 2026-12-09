import test from "node:test";
import assert from "node:assert/strict";
import { createNavScrollVisibility } from "./navScrollVisibility.js";

test("top stays visible; deliberate down hides and shorter up reveals", () => {
  const nav = createNavScrollVisibility();
  assert.equal(nav.update(60), false);
  assert.equal(nav.update(83), false);
  assert.equal(nav.update(84), true);
  assert.equal(nav.update(150), true);
  assert.equal(nav.update(145), true);
  assert.equal(nav.update(140), false);
  assert.equal(nav.update(0), false);
});
test("direction reversals discard jitter instead of accumulating it", () => {
  const nav = createNavScrollVisibility(100);
  for (const y of [104, 100, 105, 102, 108, 104]) assert.equal(nav.update(y), false);
  assert.equal(nav.update(128), true);
  for (const y of [125, 128, 124, 126]) assert.equal(nav.update(y), true);
});
test("menu/focus protection and route resets reveal and reset travel", () => {
  const nav = createNavScrollVisibility(100);
  assert.equal(nav.update(140), true);
  assert.equal(nav.update(300, true), false);
  assert.equal(nav.update(310), false);
  assert.equal(nav.update(324), true);
  assert.equal(nav.reset(600), false);
  assert.equal(nav.update(610), false);
  assert.equal(nav.update(-20), false);
});
