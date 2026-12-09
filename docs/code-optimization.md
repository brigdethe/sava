# Code optimization

9 December 2026

| Landing entry and its static runtime | Before | After | Reduction |
|---|---:|---:|---:|
| Minified JavaScript | 574.2 KB | 417.8 KB | 27.2% |
| Gzip response bodies | 178.4 KB | 134.6 KB | 24.5% |

- Shop, cart and wishlist code loads only when requested. Product/catalog dependencies stay off the initial landing-page request graph.
- Saved legacy sections remain available as lazy components; unused Navigation code was removed.
- Bag animations use synchronous LazyMotion + domAnimation with m components, preserving existing transitions and quantity behavior.
- Runtime image metadata dropped generation-only fields: 105.6 KB to48.1 KB JSON, 14.8 KB to4.9 KB gzip.
- Keyboard focus after bag-control swaps waits for destination mount and cancels if the user moves away.

39 automated tests and the production build passed. Browser checks covered the home script graph, shop navigation, cold product links, cart, wishlist, Back navigation and quantity transitions. Keyboard focus timing was corrected after those browser checks; nine focused handler cases passed. Further browser/test runs were stopped at Bright’s request.

The 3D renderer remains a separate required chunk and is excluded from the entry-only comparison above.

References: [React lazy](https://react.dev/reference/react/lazy), [Motion LazyMotion](https://motion.dev/docs/react-lazy-motion).
