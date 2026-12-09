import { responsiveImage } from "../lib/imageAssets.js";
import savedPose from "../data/category-statue-pose.json";
import { CATEGORY_PRESENCE } from "../lib/categoryComposition.js";
import { useRef } from "react";
import { useScrollEntrance } from "../lib/useScrollEntrance.js";

export default function CategoryStatue({
  pose = savedPose,
  presence = CATEGORY_PRESENCE,
  hostRef,
}) {
  const imageRef = useRef(null),
    stageRef = useRef(null);
  useScrollEntrance({
    imageRef,
    hostRef: hostRef || stageRef,
    side: "left",
    baseY: pose.y,
    baseXVw: pose.x,
    scale: pose.size * presence,
    entryTilt: pose.entryTilt ?? -12,
    finalTilt: pose.finalTilt,
    triggerOffsetY: 12,
  });
  return (
    <div
      ref={stageRef}
      className="category-statue-stage"
      style={{
        "--category-scale": pose.size,
        "--category-presence": presence,
        "--category-final-x": `${pose.x}vw`,
        "--category-final-y": `${pose.y}px`,
        "--category-final-tilt": `${pose.finalTilt}deg`,
      }}
    >
      <img
        ref={imageRef}
        className="category-statue-image"
        {...responsiveImage("https://ik.imagekit.io/fqsfbn5ad/final/sava-shopping-statue.webp", "(max-width: 809px) 100vw, 45vw")}
        width="864"
        height="1152"
        alt="Classical statue wearing sunglasses and a crop top, holding a shopping bag"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
