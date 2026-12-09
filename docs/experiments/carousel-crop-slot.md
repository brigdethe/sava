# Crop top carousel slot experiment

The prior seasonal title and parked-bag version is preserved in Git tag `checkpoint/seasonal-bag-before-carousel-slot` (commit `aeb7018`). The bag image remains at `public/assets/final/sava-paper-bag-shirts.webp`.

Current experiment removes the header and bag. A dedicated top-row item reserves space for the travelling crop. The same WebGL canvas moves into that item on arrival, inheriting carousel transforms, blur, visibility and shuffle selection. Reverse scroll returns it to the route. No second model or WebGL context is created.

Travel and docking share an aspect ratio. Quintic easing brings scale and tilt to rest at the handoff; the live slot position also handles a carousel moved before arrival.
