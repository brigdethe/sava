import test from "node:test";
import assert from "node:assert/strict";
import { createRouteLoader } from "./routeLoader.js";
import { startupRoute } from "./startupReadiness.js";

test("home does not fetch commerce routes and a requested route stays isolated", async () => {
  const fetched = [];
  const load = createRouteLoader(Object.fromEntries(["shop", "cart", "wishlist"].map(kind => [kind, () => {
    fetched.push(kind);
    return { default: kind };
  }])));
  assert.equal(await load("home"), null);
  assert.deepEqual(fetched, []);
  assert.deepEqual(await load("cart"), { default: "cart" });
  assert.deepEqual(fetched, ["cart"]);
});

test("lazy rendering and startup preparation share the same in-flight module", async () => {
  let finish;
  let requests = 0;
  const load = createRouteLoader({ shop: () => {
    requests += 1;
    return new Promise(resolve => { finish = resolve; });
  } });
  const rendering = load("shop");
  const readiness = load("shop");
  assert.equal(rendering, readiness);
  await Promise.resolve();
  assert.equal(requests, 1);
  const module = { default: "shop" };
  finish(module);
  assert.equal(await rendering, module);
  assert.equal(await load("shop"), module);
  assert.equal(requests, 1);
});

test("failed imports reject for recovery instead of leaving readiness pending", async () => {
  const failure = Error("route unavailable");
  const load = createRouteLoader({ wishlist: () => { throw failure; } });
  await assert.rejects(load("wishlist"), error => error === failure);
});

test("department, listing and product hashes share the shop chunk", async () => {
  const fetched = [];
  const load = createRouteLoader({ shop: () => {
    fetched.push("shop");
    return { default: "shop" };
  } });
  for (const route of ["#shop", "#shop/Men", "#shop/Women?collection=All%20clothing", "#shop/Women?product=shirt&variant=1"]) {
    assert.equal((await load(startupRoute(route))).default, "shop");
  }
  assert.deepEqual(fetched, ["shop"]);
});
