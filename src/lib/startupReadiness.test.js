import test from "node:test";
import assert from "node:assert/strict";
import * as readiness from "./startupReadiness.js";

const viewport = { width: 1440, height: 900 };
const visible = { top: 200, bottom: 250, left: 20, right: 160 };
const offscreen = { top: 1000, bottom: 1050, left: 20, right: 160 };
const promise = () => {
  let resolve, reject;
  const pending = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { pending, resolve, reject };
};

function img(src, bounds, decode = () => Promise.resolve(), loading = "lazy") {
  return { src, currentSrc: src, loading, decode, getBoundingClientRect: () => bounds };
}

test("keeps all six reel assets and three hero slides, plus only visible route images and explicit backgrounds", async () => {
  const decoded = [];
  const make = (src, bounds) => img(src, bounds, () => { decoded.push(src); });
  const reels = Array.from({ length: 6 }, (_, i) => make(`reel-${i}`, offscreen));
  const slides = Array.from({ length: 3 }, (_, i) => make(`hero-${i}`, offscreen));
  const first = make("opening-product", visible);
  const remote = make("lower-product", offscreen);
  const hidden = make("hidden-preview", visible);
  hidden.checkVisibility = () => false;
  const backgrounds = [];
  const cache = new Map();
  const wait = () => readiness.waitForStartupImages({
    marked: [...reels, reels[0], ...slides],
    page: [remote, first, first, hidden],
    backgrounds: [{ getBoundingClientRect: () => visible }, { getBoundingClientRect: () => offscreen }],
    viewport,
    readBackground: () => 'url("opening-surface.webp")',
    loadBackground: src => { backgrounds.push(src); },
    cache,
  });

  await wait();
  await wait();
  assert.deepEqual(decoded, ["reel-0", "reel-1", "reel-2", "reel-3", "reel-4", "reel-5", "hero-0", "hero-1", "hero-2", "opening-product"]);
  assert.deepEqual(backgrounds, ["opening-surface.webp"]);
  assert.equal(first.loading, "lazy");
  assert.equal(remote.loading, "lazy");
});

test("a fresh sample waits for the restored viewport's images", async () => {
  let restored = false;
  const decoded = [];
  const first = img("first", visible, () => { decoded.push("first"); });
  first.getBoundingClientRect = () => restored ? offscreen : visible;
  const lower = img("lower", offscreen, () => { decoded.push("lower"); });
  lower.getBoundingClientRect = () => restored ? visible : offscreen;
  const cache = new Map();
  const wait = () => readiness.waitForStartupImages({ marked: [], page: [first, lower], backgrounds: [], viewport, cache });
  await wait();
  restored = true;
  await wait();
  assert.deepEqual(decoded, ["first", "lower"]);
});

test("route preparation omits crop on shop, listing, product, cart and wishlist", async () => {
  const routes = ["#shop", "#shop/Women?collection=All%20clothing", "#shop/Women?product=one", "#cart", "#wishlist", "", "#outfits"];
  const warmed = [];
  for (const route of routes) {
    await readiness.prepareStartupRoute(route, {
      fonts: Promise.resolve(),
      preloadCrop: () => { warmed.push(route); },
    });
  }
  assert.deepEqual(warmed, ["", "#outfits"]);
});

test("font, crop, and image failures release readiness", async () => {
  const font = promise();
  const crop = promise();
  const broken = img("broken", visible, () => { throw Error("decode fails"); });
  const prep = readiness.prepareStartupRoute("", { fonts: font.pending, preloadCrop: () => crop.pending });
  const images = readiness.waitForStartupImages({ marked: [], page: [broken], backgrounds: [], viewport, cache: new Map() });
  font.reject(Error("font fails"));
  crop.reject(Error("crop fails"));
  await Promise.all([prep, images]);
});

test("only the latest viewport sample can publish completion and cleanup cancels it", async () => {
  const stale = promise();
  const current = promise();
  const disposed = promise();
  const ready = [];
  const gate = readiness.createStartupGate(value => ready.push(value));
  const first = gate.wait(() => stale.pending);
  const second = gate.wait(() => current.pending);
  stale.resolve();
  await first;
  assert.deepEqual(ready, [false, false]);
  current.resolve();
  await second;
  assert.deepEqual(ready, [false, false, true]);
  const third = gate.wait(() => disposed.pending);
  gate.dispose();
  disposed.resolve();
  await third;
  assert.deepEqual(ready, [false, false, true, false]);
});
