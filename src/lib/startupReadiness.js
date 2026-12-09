export function startupRoute(hash) {
  if (hash.startsWith("#shop")) return "shop";
  if (hash === "#cart") return "cart";
  if (hash === "#wishlist") return "wishlist";
  return "home";
}

export function prepareStartupRoute(hash, { fonts, preloadCrop }) {
  return Promise.allSettled([
    fonts,
    ...(startupRoute(hash) === "home" ? [Promise.resolve().then(preloadCrop)] : []),
  ]);
}

export function waitForStartupImages({
  marked, page, backgrounds, viewport, cache, readBackground, loadBackground,
}) {
  const { width, height, offset = 0 } = viewport;
  const inView = element => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return right > 0 && right > left && left < width && bottom > top &&
      ((bottom > 0 && top < height) || (bottom > offset && top < offset + height)) &&
      element.checkVisibility?.({ visibilityProperty: true }) !== false;
  };
  const pending = new Set();
  const waitFor = (src, load) => {
    if (!src) return;
    if (!cache.has(src)) cache.set(src, Promise.resolve().then(load));
    pending.add(cache.get(src));
  };

  for (const image of [...marked, ...page.filter(inView)]) {
    waitFor(image.currentSrc || image.src, () => image.decode());
  }
  for (const element of backgrounds.filter(inView)) {
    for (const match of readBackground(element).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      waitFor(match[1], () => loadBackground(match[1]));
    }
  }
  return Promise.allSettled(pending);
}

export function createStartupGate(update) {
  let latest = 0;
  let disposed = false;
  return {
    async wait(prepare) {
      if (disposed) return;
      const sample = ++latest;
      update(false);
      await Promise.allSettled([Promise.resolve().then(prepare)]);
      if (!disposed && latest === sample) update(true);
    },
    dispose() { disposed = true; },
  };
}
