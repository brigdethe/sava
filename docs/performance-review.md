# Sava loading and carousel performance

Measured against `27758f1`. The startup gate waits for fonts, the six reel images, the opening hero on home, and images or marked backgrounds at the initial or restored viewport. It decodes each selected URL once, keeps the listing's lazy attributes, and prewarms the crop on home. Shop, product, cart, and wishlist startup omit the crop import and model preparation.

| Build output | Baseline raw / gzip bytes | After raw / gzip bytes |
| --- | ---: | ---: |
| Entry JavaScript | 495,262 / 161,146 | 498,235 / 162,236 |
| CropRenderer chunk | 665,236 / 168,570 | 665,236 / 168,570 |
| Spin chunk | 1,837 / 675 | 1,837 / 675 |

The omitted non-home startup resources include the 665,236-byte renderer chunk and 937,272-byte GLB. Those are local artifact sizes. The renderer still triggers Vite's 500 kB warning.

The carousel now wakes for motion, layout, and visibility changes. An idle timer preserves optional automatic shuffling. With the same nine tops and eleven bottoms at desktop and phone sizes, a source-frame harness over 600 frame opportunities produced these counts.

| Work | Baseline | After |
| --- | ---: | ---: |
| RAF requests | 600 | 1 |
| Container bounds reads | 600 | 1 |
| Item style assignments | 64,802 | 110 |
| Crop pose dataset assignments | 2,400 | 4 |
| RAFs still queued | 1 | 0 |

Resizing woke one frame and updated the crop pose. The harness counts calls and assignments under controlled inputs. It measures neither browser rendering duration nor Core Web Vitals.

Deferred work includes route splitting with mount-aware scroll restoration, and responsive image derivatives with high-DPR crop and alpha checks.
