import { useEffect, useLayoutEffect, useState } from "react";
import CategoryStatue from "./CategoryStatue.jsx";
import pose from "../data/category-statue-pose.json";
import contour from "../data/category-statue-contour.json";
import {
  CATEGORY_PRESENCE,
  statueMotionBounds,
  transformSilhouette,
} from "../lib/categoryComposition.js";

const entryTilt = pose.entryTilt ?? -12;
const displayScale = pose.size * CATEGORY_PRESENCE;
const tiltSteps = Math.max(1, Math.ceil(Math.abs(pose.finalTilt - entryTilt)));
let unitTop = Infinity;
let unitBottom = -Infinity;
for (let step = 0; step <= tiltSteps; step++) {
  const angle = entryTilt + ((pose.finalTilt - entryTilt) * step) / tiltSteps;
  for (const band of transformSilhouette(contour, {
    width: 0.75,
    height: 1,
    left: 0,
    top: 0,
    scale: displayScale,
    angle,
  })) {
    unitTop = Math.min(unitTop, band.top);
    unitBottom = Math.max(unitBottom, band.bottom);
  }
}
const unitSpan = unitBottom - unitTop;

function MountedDesktopStatue({ hostRef }) {
  useLayoutEffect(() => {
    const host = hostRef.current;
    const image = host?.querySelector(".category-statue-image");
    const stage = image?.parentElement;
    if (!host || !image || !stage) return;
    let disposed = false;
    const measure = () => {
      if (disposed) return;
      const cards = host.querySelectorAll(".category-card");
      if (!cards.length) return;
      const first = cards[0];
      const last = cards[cards.length - 1];
      const stackHeight = last.offsetTop + last.offsetHeight - first.offsetTop;
      if (stackHeight <= 40) return;
      // Fit the visible cutout through its entire tilt, including heading safety.
      const imageHeight = (stackHeight - 40) / unitSpan;
      const currentImageHeight = parseFloat(
        host.style.getPropertyValue("--desktop-statue-height"),
      );
      if (
        !Number.isFinite(currentImageHeight) ||
        Math.abs(currentImageHeight - imageHeight) > 0.1
      )
        host.style.setProperty(
          "--desktop-statue-height",
          `${imageHeight.toFixed(2)}px`,
        );
      const bounds = statueMotionBounds(
        contour,
        {
          width: imageHeight * 0.75,
          height: imageHeight,
          left: 0,
          top: stage.offsetTop + image.offsetTop + pose.y,
          scale: displayScale,
        },
        entryTilt,
        pose.finalTilt,
      );
      image.style.setProperty(
        "--statue-header-clearance",
        `${bounds.clearance.toFixed(2)}px`,
      );
      const height = Math.min(stackHeight, Math.ceil(bounds.bottom + 24));
      const current = parseFloat(
        host.style.getPropertyValue("--desktop-statue-min-height"),
      );
      if (!Number.isFinite(current) || Math.abs(current - height) > 1)
        host.style.setProperty("--desktop-statue-min-height", `${height}px`);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(image);
    resize.observe(host);
    document.fonts.ready.then(measure);
    return () => {
      disposed = true;
      resize.disconnect();
      image.style.removeProperty("--statue-header-clearance");
      host.style.removeProperty("--desktop-statue-height");
      host.style.removeProperty("--desktop-statue-min-height");
    };
  }, [hostRef]);

  // CategoryStatue owns the mirrored left entrance and its scroll lifecycle.
  return <CategoryStatue hostRef={hostRef} />;
}

export default function DesktopCategoryStatue({ hostRef }) {
  const [desktop, setDesktop] = useState(
    () => window.matchMedia("(min-width:810px)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(min-width:810px)");
    const change = () => setDesktop(query.matches);
    change();
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return desktop ? <MountedDesktopStatue hostRef={hostRef} /> : null;
}
