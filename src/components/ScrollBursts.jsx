import { useId, useLayoutEffect, useRef, useState } from "react";
import reelCurve from "../data/lusion-reel-curve.json";
import { gradientChunks, ovalSamples, reelLoopPalettes, reelLoopShape } from "../lib/loopGradient.js";
import { LoopStroke, LoopStrokeDefs } from "./LoopStroke.jsx";
import "./scroll-bursts.css";

const clamp = value => Math.max(0, Math.min(1, value));
const [blue, aqua] = reelLoopPalettes;

function ovalPath(box) {
  const cx = box.x + box.width / 2, cy = box.y + box.height * .53;
  const rx = box.width / 2 + 16, ry = Math.max(16, box.height / 2 - 4), k = .5522847498;
  return `M ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx} ${cy + ry} C ${cx - rx * k} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * k} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry} C ${cx + rx * k} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx} ${cy}`;
}

export default function ScrollBursts() {
  const prefix = `sava-burst-${useId().replace(/:/g, "")}`;
  const svg = useRef(null);
  const [layout, setLayout] = useState(null);

  useLayoutEffect(() => {
    const host = svg.current.parentElement;
    let frame = 0, disposed = false;
    const measure = () => {
      frame = 0;
      if (disposed) return;
      const root = host.getBoundingClientRect();
      const rect = selector => {
        const element = host.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: box.x - root.x, y: box.y - root.y, width: box.width, height: box.height };
      };
      const products = rect(".holiday-product-grid"), categories = rect(".categories-mirror-grid");
      const deals = rect('[data-loop-word="deals"]'), shop = rect('[data-loop-word="shop"]');
      if (!products || !categories || !deals || !shop || root.width <= 0) return;
      const phone = root.width <= 809;
      const width = root.width, height = root.height;
      const productEnd = products.y + products.height;
      const scale = width * (phone ? 1.65 : 1.06);
      const curveHeight = reelCurve.viewBox[3] * scale;
      const bands = [
        { id: "orange", colors: blue, top: phone ? products.y + products.height * .44 : products.y - 210, flip: true },
        { id: "amber", colors: aqua, top: phone ? categories.y + categories.height + 10 : Math.max(productEnd + 560, height - curveHeight - 20), flip: false },
      ];
      const paths = bands.map(band => ({
        ...band, type: "edge",
        ...reelLoopShape(reelCurve, { anchorX: band.flip ? width : 0, top: band.top, scale, flipped: band.flip }, band.colors),
        trigger: band.top,
        travel: Math.min(phone ? 460 : 820, curveHeight * .85),
      }));
      const title = (id, box, colors) => {
        const points = ovalSamples(box);
        // Closed title rings return to their starting tone at the seam.
        const progress = points.map((_, i) => 1 - Math.abs(2 * i / (points.length - 1) - 1));
        return { id, type: "title", d: ovalPath(box), chunks: gradientChunks(points, progress, colors), trigger: box.y, travel: phone ? 150 : 220 };
      };
      paths.push(
        title("deals", deals, blue),
        title("shop", shop, aqua),
      );
      const next = { width, height, paths };
      setLayout(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    [host, ...host.querySelectorAll("h2,.holiday-product-grid,.categories-mirror-grid")].forEach(element => observer.observe(element));
    window.addEventListener("resize", schedule, { passive: true });
    document.fonts.ready.then(schedule);
    measure();
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", schedule); };
  }, []);

  useLayoutEffect(() => {
    if (!layout) return;
    const host = svg.current.parentElement;
    const paths = [...svg.current.querySelectorAll("[data-burst-reveal]")];
    const fields = [...svg.current.querySelectorAll("[data-burst]")];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, lastTime = 0;
    const progress = layout.paths.map(() => null);
    const draw = time => {
      frame = 0;
      const cursor = innerHeight * .84 - host.getBoundingClientRect().top;
      const elapsed = lastTime ? Math.min(time - lastTime, 64) : 16;
      lastTime = time;
      let moving = false;
      layout.paths.forEach((item, index) => {
        const raw = clamp((cursor - item.trigger) / item.travel);
        const target = motion.matches ? 1 : raw < .5 ? 2 * raw * raw : 1 - 2 * (1 - raw) * (1 - raw);
        let value = progress[index];
        value = value === null || motion.matches ? target : value + (target - value) * (1 - Math.exp(-elapsed / 75));
        if (Math.abs(value - target) < .0002) value = target;
        else moving = true;
        progress[index] = value;
        fields[index].style.setProperty("--burst-progress", String(value));
        paths[index].style.strokeDashoffset = String(1 - value);
        paths[index].style.opacity = value > .0001 ? "1" : "0";
      });
      if (moving) frame = requestAnimationFrame(draw);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    motion.addEventListener("change", schedule);
    schedule();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); motion.removeEventListener("change", schedule); };
  }, [layout]);

  return <svg ref={svg} className="scroll-bursts" width={layout?.width || 1} height={layout?.height || 1} viewBox={`0 0 ${layout?.width || 1} ${layout?.height || 1}`} aria-hidden="true" focusable="false">
    <defs>
      {layout?.paths.map(path => <LoopStrokeDefs key={path.id} prefix={prefix} path={path} width={layout.width} height={layout.height} />)}
    </defs>
    {layout?.paths.map(path => <LoopStroke key={path.id} prefix={prefix} path={path} />)}
  </svg>;
}
