import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import reelCurve from "../data/lusion-reel-curve.json";
import { listingLoopLayout, visibleListingLoops } from "../lib/listingLoops.js";
import { reelLoopPalettes, reelLoopShape } from "../lib/loopGradient.js";
import { LoopStroke, LoopStrokeDefs } from "./LoopStroke.jsx";
import "./scroll-bursts.css";

const ListingStroke = memo(function ListingStroke({ prefix, path, width, height }) {
  return <>
    <defs><LoopStrokeDefs prefix={prefix} path={path} width={width} height={height} /></defs>
    <LoopStroke prefix={prefix} path={path} />
  </>;
});

export default function ListingLoops() {
  const layer = useRef(null);
  const prefix = `sava-listing-${useId().replace(/:/g, "")}`;
  const [view, setView] = useState(null);

  useLayoutEffect(() => {
    const element = layer.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width:809px)");
    let frame = 0;
    let dimensions, layout;

    function update() {
      frame = 0;
      const { width, height, top } = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const isPhone = phone.matches;
      if (!dimensions || dimensions.width !== width || dimensions.height !== height ||
          dimensions.viewportHeight !== viewportHeight || dimensions.phone !== isPhone) {
        dimensions = { width, height, viewportHeight, phone: isPhone };
        layout = listingLoopLayout({ ...dimensions, aspect: reelCurve.viewBox[3] });
      }
      const bands = visibleListingLoops(layout, top, motion.matches);
      const next = { layout, bands };
      setView(previous => previous?.layout === next.layout && previous.bands.length === bands.length &&
        previous.bands.every((band, i) => band.index === bands[i].index && band.progress === bands[i].progress)
        ? previous : next);
    }

    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    // The listing shell also catches vertical shifts from the toolbar and chips.
    observer.observe(element.parentElement.parentElement);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    motion.addEventListener("change", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  const { width, scale, curveHeight, strokePadding } = view?.layout ?? {};
  const paths = useMemo(() => width ? reelLoopPalettes.map((colors, index) => {
    const flipped = index === 0;
    const left = (width - scale) / 2;
    const positioning = { anchorX: flipped ? width - left : left, top: strokePadding, scale, flipped };
    return { id: "reel", type: "edge", ...reelLoopShape(reelCurve, positioning, colors) };
  }) : [], [width, scale, strokePadding]);
  const height = curveHeight + strokePadding * 2;

  return <div ref={layer} className="listing-loops" aria-hidden="true" data-loop-count={view?.layout.count ?? 0}>
    {view?.bands.map(band => <svg
      key={band.index}
      className="listing-loop"
      data-loop-index={band.index}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      focusable="false"
      style={{ top: band.top - strokePadding, visibility: band.progress > .0001 ? undefined : "hidden", "--burst-progress": band.progress }}
    >
      <ListingStroke prefix={`${prefix}-${band.index}`} path={paths[band.flipped ? 0 : 1]} width={width} height={height} />
    </svg>)}
  </div>;
}
