import test from "node:test";
import assert from "node:assert/strict";
import { createImageAssets } from "./imageAssets.js";

const variants = [
  { src: "/assets/optimized/shirt-480.webp", width: 480, height: 640 },
  { src: "/assets/optimized/shirt-960.webp", width: 960, height: 1280 },
  { src: "/assets/optimized/shirt-1440.webp", width: 1440, height: 1920 },
];
const assets = createImageAssets({
  "/assets/shirt.png": { src: variants[1].src, width: 1440, height: 1920, variants },
});

test("responsive images advertise the complete width ladder and keep original aspect ratio", () => {
  assert.deepEqual(assets.responsiveImage("/assets/shirt.png", "235px"), {
    src: variants[1].src,
    srcSet: variants.map(item => `${item.src} ${item.width}w`).join(", "),
    sizes: "235px",
    width: 1440,
    height: 1920,
  });
});

test("background assets choose the smallest adequate image and cap at native size", () => {
  assert.equal(assets.imageAsset("/assets/shirt.png", 400), variants[0].src);
  assert.equal(assets.imageAsset("/assets/shirt.png", 600), variants[1].src);
  assert.equal(assets.imageAsset("/assets/shirt.png", 2000), variants[2].src);
  assert.equal(assets.imageAsset("/assets/shirt.png"), variants[2].src);
});

test("unmapped URLs and inline crops keep their original source without invented candidates", () => {
  for (const source of ["/new-image.png", "https://example.test/image.webp?a=1", "data:image/gif;base64,R0lGODlhAQABAAAAACw="]) {
    assert.deepEqual(assets.responsiveImage(source), { src: source });
    assert.equal(assets.imageAsset(source), source);
  }
});

test("existing responsive image objects retain their candidates when they are not optimized", () => {
  const source = { src: "/fallback.png", srcSet: "/small.png 400w, /large.png 800w", width: 800, height: 1000 };
  assert.deepEqual(assets.responsiveImage(source, "200px"), { ...source, sizes: "200px" });
  assert.equal(assets.imageAsset(source), source.src);
  assert.equal(assets.responsiveImage(null).src, "");
});
