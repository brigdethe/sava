import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { listingLoopLayout, visibleListingLoops } from "./listingLoops.js";
import { reelLoopPoints, reelLoopPalettes } from "./loopGradient.js";

const reel = JSON.parse(readFileSync(new URL("../data/lusion-reel-curve.json", import.meta.url), "utf8"));
const aspect = reel.viewBox[3];
const layoutAt = (width, height, viewportHeight, phone = false) =>
  listingLoopLayout({ width, height, viewportHeight, phone, aspect });

test("loop count follows the full measured grid height without a fixed cap", () => {
  const desktop = layoutAt(1241, 8946, 820);
  const long = layoutAt(1241, 24000, 820);
  assert.equal(desktop.count, 11);
  assert.equal(long.count, 30);
  assert.equal(layoutAt(1241, 0, 820).count, 0);
  for (const { count, pitch, curveHeight, offsetY } of [desktop, long]) {
    assert.ok(pitch <= 820 && pitch >= 700);
    assert.ok(offsetY >= -1e-10);
    assert.ok(Math.abs((count - 1) * pitch + offsetY + curveHeight / 2 - (count - .5) * pitch) < 1e-9);
  }
  assert.ok(Math.abs(long.count * long.pitch - 24000) < 1e-9);
});

test("filtered, resized, and denser grids recompute pitch, count and uniform scale", () => {
  const desktop = layoutAt(1241, 8946, 820);
  const filtered = layoutAt(1241, 370, 820);
  const phone = layoutAt(390, 16200, 780, true);
  const dense = layoutAt(390, 3900, 780, true);
  assert.equal(filtered.count, 1);
  assert.equal(filtered.pitch, 370);
  assert.equal(visibleListingLoops(filtered, -7700).length, 0);
  assert.equal(phone.count, 21);
  assert.equal(dense.count, 5);
  assert.ok(filtered.scale < desktop.scale);
  assert.equal(phone.scale, 390 * 1.65);
  for (const layout of [desktop, filtered, phone, dense]) {
    assert.ok(Math.abs(layout.curveHeight / layout.scale - aspect) < 1e-12);
    assert.ok(layout.curveHeight <= layout.pitch + 1e-10);
  }
});

test("reel parity mirrors every original sample and keeps the original gradient pair", () => {
  const layout = layoutAt(390, 3900, 780, true);
  const bands = visibleListingLoops(layout, -350);
  assert.deepEqual(bands.slice(0, 2).map(({ flipped }) => flipped), [true, false]);
  assert.deepEqual(reelLoopPalettes, [["#2a38ee", "#5a90ff"], ["#1285dc", "#94fffb"]]);
  const { scale } = layout;
  const offsetX = (390 - scale) / 2;
  const normal = reelLoopPoints(reel, { anchorX: offsetX, top: 17, scale, flipped: false });
  const mirror = reelLoopPoints(reel, { anchorX: 390 - offsetX, top: 17, scale, flipped: true });
  assert.equal(normal.length, reel.points.length);
  assert.equal(mirror.length, reel.points.length);
  for (const [index, [x, y]] of reel.points.entries()) {
    assert.ok(Math.abs(normal[index][0] - offsetX - x * scale) < 1e-10);
    assert.equal(normal[index][1], 17 + y * scale);
    assert.equal(normal[index][1], mirror[index][1]);
    assert.ok(Math.abs(normal[index][0] + mirror[index][0] - 390) < 1e-10);
  }
});

test("only nearby loops render even deep into a long listing; their draw rewinds on reverse", () => {
  const layout = layoutAt(1241, 24000, 820);
  const index = 25;
  const top = index * layout.pitch + layout.offsetY;
  const stateAt = (offset, reducedMotion = false) => {
    const bands = visibleListingLoops(layout, -(top + offset), reducedMotion);
    assert.ok(bands.length <= 5);
    return bands.find(band => band.index === index);
  };
  const before = stateAt(-780);
  const partial = stateAt(-410);
  const full = stateAt(60);
  assert.equal(before.progress, 0);
  assert.ok(partial.progress > 0 && partial.progress < 1);
  assert.equal(full.progress, 1);
  assert.deepEqual(stateAt(-410), partial);
  assert.equal(stateAt(-780, true).progress, 1);
  assert.equal(stateAt(60, true).progress, 1);
});

test("the last loop finishes when the grid bottom reaches the viewport bottom", () => {
  const viewportHeight = 900;
  const height = 901;
  const layout = layoutAt(1241, height, viewportHeight);
  const bottomAligned = viewportHeight - height;
  const finalProgressAt = gridTop =>
    visibleListingLoops(layout, gridTop).find(band => band.index === 1).progress;

  assert.equal(layout.count, 2);
  const approaching = finalProgressAt(bottomAligned + 40);
  assert.ok(approaching > 0 && approaching < 1);
  assert.equal(finalProgressAt(bottomAligned), 1);
  assert.equal(finalProgressAt(bottomAligned + 40), approaching);
});

test("a short one-loop grid can finish entirely below the normal reveal cursor", () => {
  const viewportHeight = 900;
  const height = 120;
  const layout = layoutAt(1241, height, viewportHeight);
  const bottomAligned = viewportHeight - height;

  assert.equal(layout.count, 1);
  assert.equal(visibleListingLoops(layout, bottomAligned + 100)[0].progress, 0);
  const [{ progress }] = visibleListingLoops(layout, bottomAligned + 40);
  assert.ok(progress > 0 && progress < 1);
  assert.equal(visibleListingLoops(layout, bottomAligned)[0].progress, 1);
});
