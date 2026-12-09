import { useId, useLayoutEffect, useRef, useState } from "react";
import { advanceStoryProgress, getStoryMotion } from "../lib/crop-story-motion.js";
import { getStoryColor } from "../lib/crop-story-color.js";
import SeasonalCrop from "./SeasonalCrop.jsx";
import "./crop-showcase.css";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const stories = ["About Sava", "Our Services", "FAQs"];
const questions = [
  ["Who can I shop for?", "Explore Women, Men, Unisex, Kids and Plus size. Start with a department, then browse its clothing categories or see what’s new."],
  ["Looking for something specific?", "Search by name or browse a category. Within a collection, use the filters to narrow your choices by color and price, or sort by price."],
  ["Can I choose a different color or size?", "Open a product to see its available colors and sizes. Select the options you want before adding the piece to your bag."],
  ["How do I save a piece for later?", "Tap the heart on a product to add it to your wishlist. Open Wishlist from the navigation to revisit your saved pieces; tap the heart again to remove one."],
  ["Can I change what’s in my bag?", "Yes. Open your bag to review the pieces you’ve added, adjust their quantities or remove an item. Continue shopping whenever you want to add something else."],
  ["What currency are the prices in?", "Prices marked ₵ are in Ghanaian cedis. Your bag shows the item prices and subtotal, with delivery listed separately."],
];

function StoryQuestions() {
  const [expanded, setExpanded] = useState(null);
  const id = useId();
  return <div className="crop-story-questions">
    {questions.map(([question, answer], index) => {
      const open = expanded === index;
      return <div className="crop-story-question" key={question}>
        <h3><button type="button" id={`${id}-question-${index}`} aria-expanded={open}
          aria-controls={`${id}-answer-${index}`} onClick={() => setExpanded(open ? null : index)}>
          <span>{question}</span><span className="crop-story-question-icon" aria-hidden="true" />
        </button></h3>
        <div className={`crop-story-answer${open ? " is-open" : ""}`} id={`${id}-answer-${index}`}
          role="region" aria-labelledby={`${id}-question-${index}`} aria-hidden={!open} inert={open ? undefined : ""}>
          <div><p>{answer}</p></div>
        </div>
      </div>;
    })}
  </div>;
}

function StoryContents({ index }) {
  if (index === 0) {
    return <>
      <p className="crop-story-label">{stories[index]}</p>
      <h2 id="crop-story-0">Good clothes. Your own way. The Sava way.</h2>
      <p>Find everyday staples and standout pieces that feel like you, from easy layers to a look worth dressing up for.</p>
      <p>A good wardrobe makes room for both: the shirt you reach for all week and the piece you save for a different kind of evening.</p>
      <p>Explore clothing across Women, Men, Unisex, Kids and Plus size. Follow a favorite color, try a new silhouette, or keep it simple with the essentials.</p>
      <div className="crop-story-links"><a href="#shop">Find your next piece</a></div>
    </>;
  }

  if (index === 1) {
    return <>
      <h2 id="crop-story-1">{stories[index]}</h2>
      <p>From finding a piece to making it yours, here’s what we do.</p>
      <ul className="crop-story-services">
        <li><strong>Selling</strong><p>Clothing for everyday wear and occasions worth dressing for. Browse our collections for staples, layers and standout pieces.</p></li>
        <li><strong>Buying</strong><p>Explore the options, compare colors and prices, and choose the pieces that fit your style. Keep your favorites close while you decide.</p></li>
        <li><strong>Shipping</strong><p>Getting your chosen pieces from Sava to you. Review delivery details before completing your purchase.</p></li>
      </ul>
      <div className="crop-story-links">
        <a href="#shop">Browse collections</a>
      </div>
    </>;
  }

  return <>
    <h2 id="crop-story-2">{stories[index]}</h2>
    <p>A few things to know as you browse, save and shop.</p>
    <StoryQuestions />
  </>;
}

export default function CropShowcase() {
  const track = useRef(null);
  const stage = useRef(null);
  const garment = useRef(null);
  const [reduced, setReduced] = useState(() => matchMedia(REDUCED_MOTION).matches);
  const [scene, setScene] = useState(() => ({ motion: getStoryMotion(0), travel: 0 }));

  useLayoutEffect(() => {
    const preference = matchMedia(REDUCED_MOTION);
    const change = () => setReduced(preference.matches);
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, []);

  useLayoutEffect(() => {
    if (reduced) return;
    const section = track.current;
    const viewport = stage.current;
    const path = garment.current;
    const shirt = path.firstElementChild;
    let frame = 0, cursor = null, previousTime = 0;

    const draw = (time) => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const target = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height - viewport.clientHeight)));
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 1000 / 60;
      previousTime = time;
      cursor = advanceStoryProgress(cursor, target, elapsed);
      const motion = getStoryMotion(cursor);
      const travel = motion.position * Math.max(0, path.clientWidth - shirt.offsetWidth);
      setScene(previous => previous.motion === motion && previous.travel === travel
        ? previous
        : { motion, travel });
      if (cursor !== target) frame = requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (!frame) {
        previousTime = 0;
        frame = requestAnimationFrame(draw);
      }
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(section);
    resize.observe(path);
    resize.observe(shirt);
    window.addEventListener("scroll", schedule, { passive: true });
    draw(performance.now());

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
    };
  }, [reduced]);

  const { motion, travel } = scene;
  return (
    <section id="crop-showcase" className="crop-showcase" ref={track} aria-label="Discover Sava">
      <div className="crop-showcase-stage" ref={stage} data-story-index={reduced ? undefined : motion.story}>
        <div className="crop-story-mobile-surface" aria-hidden="true" />
        {stories.map((title, index) => {
          const visible = motion.story === index;
          const active = reduced || (visible && motion.opacity === 1);
          return (
            <article
              key={title}
              className={`crop-story crop-story-${index}`}
              aria-labelledby={`crop-story-${index}`}
              aria-hidden={active ? undefined : true}
              inert={active ? undefined : ""}
              style={{
                "--photo-clip": `${(1 - motion.reveals[index]) * 100}%`,
                "--story-opacity": visible ? motion.opacity : 0,
              }}
            >
              <div className="crop-story-photo" data-startup-background="" aria-hidden="true" />
              <div className="crop-story-card">
                <div className="crop-story-scroll">
                  <StoryContents index={index} />
                </div>
              </div>
            </article>
          );
        })}
        <div className="crop-showcase-garment-track" ref={garment} style={{ "--shirt-x": `${travel}px` }}>
          <SeasonalCrop
            key={reduced ? "still" : "scroll"}
            variant="polo"
            color={reduced ? "#72263d" : getStoryColor(motion)}
            travelX={reduced ? 0 : travel}
            scrollRotation={reduced ? 0 : motion.rotation}
          />
        </div>
      </div>
    </section>
  );
}
