import { useLayoutEffect, useRef } from "react";
import "./statue-doodles.css";

const heart = "M 12 21 C 9 18 2 13 2 7 C 2 1 9 0 12 5 C 15 0 22 1 22 7 C 22 13 15 18 12 21 Z";

/** A sibling overlay follows the existing image pose without changing it. */
export default function StatueDoodles({ imageRef, variant }) {
  const layer = useRef(null);
  useLayoutEffect(() => {
    const image = imageRef.current, svg = layer.current;
    if (!image || !svg) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false, drawn = false;
    const reveal = () => {
      const box = image.getBoundingClientRect();
      const visible = inView && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
      if (!visible) return;
      const entrance = parseFloat(getComputedStyle(image).getPropertyValue("--scroll-enter-x"));
      if (drawn || (!reduced.matches && (!Number.isFinite(entrance) || Math.abs(entrance) > .8))) return;
      drawn = true;
      svg.classList.toggle("is-static", reduced.matches);
      svg.classList.add("is-drawn");
    };
    const sync = () => {
      const style = getComputedStyle(image);
      Object.assign(svg.style, {
        left: `${image.offsetLeft}px`, top: `${image.offsetTop}px`,
        width: `${image.offsetWidth}px`, height: `${image.offsetHeight}px`,
        transform: style.transform, transformOrigin: style.transformOrigin,
      });
      reveal();
    };
    sync();
    const resize = new ResizeObserver(sync);
    resize.observe(image);
    const motion = new MutationObserver(sync);
    motion.observe(image, { attributes: true, attributeFilter: ["style"] });
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) {
        drawn = false;
        svg.classList.remove("is-drawn", "is-static");
      } else reveal();
    });
    visibility.observe(image);
    const motionPreference = () => {
      if (reduced.matches && drawn) svg.classList.add("is-static");
      reveal();
    };
    reduced.addEventListener("change", motionPreference);
    window.addEventListener("resize", sync);
    return () => {
      resize.disconnect(); motion.disconnect(); visibility.disconnect();
      reduced.removeEventListener("change", motionPreference);
      window.removeEventListener("resize", sync);
    };
  }, [imageRef]);
  const christmas = variant === "christmas";
  return <svg ref={layer} className={`statue-doodles statue-doodles-${variant}`} viewBox="0 0 864 1152" aria-hidden="true" focusable="false">
    <g className="statue-doodle-primary" transform={christmas ? "translate(330 275) rotate(-15)" : "translate(586 300) rotate(14)"}>
      <path className="statue-doodle-heart" d={heart} pathLength="1" />
    </g>
    <g className="statue-doodle-wiggle-position">
      <path className="statue-doodle-wiggle" pathLength="1" d={christmas
        ? "M 355 365 C 340 350 328 366 340 376 C 352 386 340 402 326 389"
        : "M 636 391 C 650 378 662 393 650 404 C 638 415 650 429 664 418"} />
    </g>
    <g transform={christmas ? "translate(692 494) rotate(18) scale(.7)" : "translate(244 539) rotate(-16) scale(.7)"}>
      <path className="statue-doodle-heart statue-doodle-heart-small" d={heart} pathLength="1" />
    </g>
  </svg>;
}
