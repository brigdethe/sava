import { useEffect, useLayoutEffect, useRef, useState } from "react";
import CategoryStatueController from "./CategoryStatueController.jsx";
import CategoryStatue from "./CategoryStatue.jsx";
import CategoryLinks from "./CategoryLinks.jsx";
import pose from "../data/category-statue-pose.json";
import savedPhonePose from "../data/category-statue-phone-pose.json";
import contour from "../data/category-statue-contour.json";
import {
  categoryCurveX,
  CATEGORY_PRESENCE,
  CATEGORY_PHONE_PRESENCE,
  statueMotionBounds,
} from "../lib/categoryComposition.js";

export default function CategoryComposition() {
  const host = useRef(null);
  const [phone, setPhone] = useState(
    () => matchMedia("(max-width:809px)").matches,
  );
  const [phonePose, setPhonePose] = useState(savedPhonePose);
  const activePose = phone ? phonePose : pose;
  const presence = phone ? CATEGORY_PHONE_PRESENCE : CATEGORY_PRESENCE;
  useEffect(() => {
    const query = matchMedia("(max-width:809px)");
    const change = () => setPhone(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  useLayoutEffect(() => {
    const scene = host.current;
    const image = scene.querySelector(".category-statue-image");
    const stage = image.parentElement;
    const list = scene.querySelector(".category-index");
    const links = [...list.querySelectorAll(".category-index-link")];
    let disposed = false;
    const measure = () => {
      if (disposed) return;
      const bounds = statueMotionBounds(
        contour,
        {
          width: image.offsetWidth,
          height: image.offsetHeight,
          left: 0,
          top: stage.offsetTop + image.offsetTop + activePose.y,
          scale: activePose.size * presence,
        },
        activePose.entryTilt ?? -12,
        activePose.finalTilt,
      );
      image.style.setProperty(
        "--statue-header-clearance",
        `${bounds.clearance.toFixed(2)}px`,
      );
      const height = Math.ceil(
        Math.max(list.offsetHeight + 24, bounds.bottom + 24),
      );
      if (Math.abs(parseFloat(scene.style.minHeight || 0) - height) > 1)
        scene.style.minHeight = `${height}px`;
      links.forEach((link, index) =>
        link.style.setProperty(
          "--category-row-x",
          `${categoryCurveX(index, link.offsetWidth, scene.clientWidth).toFixed(2)}px`,
        ),
      );
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(scene);
    resize.observe(image);
    resize.observe(list);
    window.addEventListener("resize", measure, { passive: true });
    document.fonts.ready.then(measure);
    return () => {
      disposed = true;
      resize.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [activePose, presence]);
  return (
    <>
      <div
        ref={host}
        className="categories-editorial-layout category-composition"
      >
        <CategoryStatue pose={activePose} presence={presence} hostRef={host} />
        <CategoryLinks />
      </div>
      {import.meta.env.DEV && phone && (
        <CategoryStatueController onPose={setPhonePose} />
      )}
    </>
  );
}
