import { responsiveImage } from "../lib/imageAssets.js";
import { useEffect, useRef, useState } from "react";

const slides = [
  { title: "Style in Motion", description: "New-season pieces made for everyday confidence.", image: "style-in-motion", imageUrl: "https://ik.imagekit.io/fqsfbn5ad/final/sava-pexels-20668096.webp", position: "center center", brightness: .9, category: "Popular T-shirts", thumbnail: "t-shirts" },
  { title: "Made to Stand Out", description: "Modern layers made for days that keep moving.", image: "slide-two", imageUrl: "https://ik.imagekit.io/fqsfbn5ad/final/sava-neutral-boutique-display.webp", position: "center center", brightness: .85, category: "Popular Jackets", thumbnail: "jackets" },
  { title: "The Style Reset", description: "Clean silhouettes, soft textures, standout ease.", image: "style-reset", imageUrl: "https://ik.imagekit.io/fqsfbn5ad/final/sava-mannequin-dress-display.webp?updatedAt=1796623609203", position: "center top", brightness: .85, category: "Popular Pants", thumbnail: "pants" },
];
const DURATION = 10000;

function AnimatedText({ text, className }) {
  let index = 0;
  return <span className={className} aria-label={text}>{text.split(" ").map((word, w) =>
    <span className="editorial-word" aria-hidden="true" key={w}>
      {Array.from(word).map((letter, i) => <span className="editorial-letter" key={i} style={{ "--letter-delay": `${index++ * 14}ms` }}>{letter}</span>)}
      {w < text.split(" ").length - 1 ? "\u00a0" : ""}
    </span>
  )}</span>;
}

export default function EditorialHero({ ready = true }) {
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pointer = useRef(null);
  const current = slides[active];
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!ready || paused || reducedMotion) return;
    const timer = setTimeout(() => { setActive(value => (value + 1) % slides.length); setCycle(value => value + 1); }, DURATION);
    return () => clearTimeout(timer);
  }, [active, cycle, ready, paused, reducedMotion]);
  const select = (index) => { setActive((index + slides.length) % slides.length); setCycle(value => value + 1); };
  return <section id="hero" className={`editorial-hero${ready ? " is-ready" : ""}`} aria-label="Seasonal collections" aria-roledescription="carousel"
    onPointerDown={event => { pointer.current = { x: event.clientX, y: event.clientY }; }}
    onPointerUp={event => {
      if (!pointer.current) return;
      const dx = event.clientX - pointer.current.x, dy = event.clientY - pointer.current.y;
      pointer.current = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) select(active + (dx < 0 ? 1 : -1));
    }}
    onPointerCancel={() => { pointer.current = null; }}
    onKeyDown={event => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); select(active + (event.key === "ArrowRight" ? 1 : -1)); } }}>
    <div className="editorial-images" aria-hidden="true">{slides.map((slide, index) =>
      <img key={slide.image} data-startup-image="" className={`editorial-image${index === active ? " is-active" : ""}`} {...responsiveImage(slide.imageUrl || `/assets/ecom/${slide.image}.png`, "100vw")} alt="" fetchpriority={index === 0 ? "high" : "auto"} draggable="false" style={{ objectPosition: slide.position, filter: `brightness(${slide.brightness})` }} />
    )}</div>
    <div className="editorial-content">
      <div key={`${active}-${ready}`} className="editorial-copy" role="group" aria-roledescription="slide" aria-label={`${active + 1} of ${slides.length}`}>
        <h1><AnimatedText text={current.title} /></h1>
        <p><AnimatedText text={current.description} /></p>
        <a className="editorial-shop" href="#outfits">Shop Now</a>
      </div>
      <div className="editorial-pagination" aria-label="Choose collection">
        {slides.map((slide, index) => <button key={slide.title} type="button" aria-label={`Show ${slide.title}`} aria-current={index === active ? "true" : undefined} onClick={() => select(index)}>
          <span key={`${cycle}-${ready}-${paused}`} className={index === active ? "is-active" : ""} style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !ready || reducedMotion ? "paused" : "running", transform: index === active && reducedMotion ? "scaleX(1)" : undefined }} />
        </button>)}
        <button className="editorial-pause" type="button" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(value => !value)}><svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">{paused ? <path d="m3 1 8 5-8 5Z" /> : <path d="M2 1h3v10H2zm5 0h3v10H7z" />}</svg></button>
      </div>
    </div>
    <a key={active} className="editorial-product" href="#outfits">
      <img data-startup-image="" {...responsiveImage(`/assets/ecom/${current.thumbnail}.png`, "90px")} alt="" />
      <span><strong>{current.category}</strong><span>Shop now <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M3 13 13 3M3 3h10v10" /></svg></span></span>
    </a>
  </section>;
}






