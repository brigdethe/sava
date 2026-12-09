import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gradientColor, gradientChunks, ovalSamples } from "./loopGradient.js";

test("Lusion's eased hue interpolation takes the short route through hue", () => {
  assert.equal(gradientColor("#ff0000", "#00ff00", 0), "#ff0000");
  assert.equal(gradientColor("#ff0000", "#00ff00", 1), "#00ff00");
  assert.equal(gradientColor("#ff0000", "#00ff00", .5), "#80ff00");
  const wrapped = gradientColor("#ff002b", "#ff2b00", .5);
  assert.ok(parseInt(wrapped.slice(1, 3), 16) > 250);
  assert.ok(parseInt(wrapped.slice(3, 5), 16) < 40);
  assert.ok(parseInt(wrapped.slice(5, 7), 16) < 40);
});

test("colored chunks retain all original route samples and progress", () => {
  const curve = JSON.parse(readFileSync(new URL("../data/lusion-reel-curve.json", import.meta.url), "utf8"));
  const chunks = gradientChunks(curve.points, curve.progress, ["#2a38ee", "#5a90ff"]);
  assert.ok(chunks.length < 50);
  const retained = new Set(chunks.flatMap(chunk => chunk.indices));
  assert.equal(retained.size, curve.points.length);
  assert.deepEqual(chunks[0].start, curve.points[0]);
  assert.deepEqual(chunks.at(-1).end, curve.points.at(-1));
  assert.equal(chunks[0].revealStart, 0);
  assert.equal(chunks.at(-1).revealEnd, 1);
  assert.equal(chunks[0].colors[0], gradientColor("#2a38ee", "#5a90ff", curve.progress[0]));
  assert.equal(chunks.at(-1).colors.at(-1), gradientColor("#2a38ee", "#5a90ff", curve.progress.at(-1)));
  for (let i = 1; i < chunks.length; i++) {
    assert.equal(chunks[i].indices[0], chunks[i - 1].indices.at(-1) - 1);
    assert.ok(chunks[i].revealStart < chunks[i - 1].revealEnd);
    assert.ok(chunks[i].revealEnd > chunks[i].revealStart);
  }
});

test("title shading samples preserve the closed cubic oval's cardinal points", () => {
  const points = ovalSamples({ x: 20, y: 30, width: 200, height: 80 });
  const cx = 120, cy = 72.4;
  assert.deepEqual(points[0], [236, cy]);
  assert.deepEqual(points[20], [cx, cy + 36]);
  assert.deepEqual(points[40], [4, cy]);
  assert.deepEqual(points[60], [cx, cy - 36]);
  assert.deepEqual(points.at(-1), points[0]);
});
