import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";

const items = ["SHIRTS", "TWOFER", "ZIP-UPS", "KNITWEAR", "EVERYDAY", "DRESSES", "TAILORING", "ESSENTIALS"].map((title, id) => ({ id, title }));
function RulerLines({ bottom = false }) {
  return <div className={`ruler-lines${bottom ? " ruler-lines-bottom" : ""}`} aria-hidden="true">{Array.from({ length: 101 }, (_, index) => <i key={index} className={index === 50 ? "ruler-center" : index % 5 === 0 ? "ruler-major" : ""} style={{ left: `${index}%` }} />)}</div>;
}
// Adapted from Isaiah Bjork's supplied Ruler Carousel (21st.dev).
export function RulerCarousel({ originalItems = items }) {
  const count = originalItems.length;
  const [active, setActive] = useState(count);
  const [step, setStep] = useState(400);
  const [resetting, setResetting] = useState(false);

  const [interacting, setInteracting] = useState(false);
  const viewport = useRef(null);
  const reduce = useReducedMotion();
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setStep(Math.min(500, entry.contentRect.width * .72)));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (reduce || interacting || resetting || !count) return;
    const timer = setTimeout(() => setActive(index => index + 1), 3000);
    return () => clearTimeout(timer);
  }, [active, count, reduce, interacting, resetting]);
  if (!count) return null;
  const selected = ((active % count) + count) % count;
  const move = delta => { if (!resetting) setActive(index => Math.max(0, Math.min(count * 3 - 1, index + delta))); };
  const settle = () => {
    if (active >= count && active < count * 2) return;
    setResetting(true);
    setActive(count + selected);
    requestAnimationFrame(() => requestAnimationFrame(() => setResetting(false)));
  };
  return <section className="ruler-prefooter" aria-label="Explore the SavaKlodin edit" aria-roledescription="carousel" onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }} onKeyDown={event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1); }
  }}>
    <p className="ruler-eyebrow">THE SAVAKLODIN EDIT</p>
    <div className="ruler-carousel" ref={viewport}>
      <RulerLines />
      <div className="ruler-window">
        <motion.div className="ruler-track" initial={false} animate={{ x: -(active + .5) * step }} transition={resetting || reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 }} onAnimationComplete={settle}>
          {Array.from({ length: 3 }, (_, copy) => originalItems.map((item, index) => {
            const position = copy * count + index;
            return <motion.button key={`${copy}-${item.id}`} type="button" style={{ width: step }} className={`ruler-item${position === active ? " is-active" : ""}`} tabIndex={position === active ? 0 : -1} aria-current={position === active ? "true" : undefined} onClick={() => setActive(position)} animate={{ scale: position === active ? 1 : .75, opacity: position === active ? 1 : .35 }} transition={resetting || reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 25 }}>{Array.from(item.title).map((letter, letterIndex) => <motion.span key={letterIndex} style={{ display: "inline-block", whiteSpace: "pre" }} animate={{ y: position === active ? 0 : 5 }} transition={resetting || reduce ? { duration: 0 } : { type: "spring", stiffness: 350, damping: 22, delay: position === active ? letterIndex * .035 : 0 }}>{letter}</motion.span>)}</motion.button>;
          }))}
        </motion.div>
      </div>
      <RulerLines bottom />
    </div>
    <div className="ruler-controls">
      <button type="button" aria-label="Previous category" onClick={() => move(-1)}><ArrowLeft size={18} /></button>
      <span aria-live={interacting ? "polite" : "off"}>{selected + 1}<span className="ruler-divider"> / </span>{count}</span>
      <button type="button" aria-label="Next category" onClick={() => move(1)}><ArrowRight size={18} /></button>
    </div>
  </section>;
}




