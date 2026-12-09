import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { navigateShop } from "../lib/navigation.js";
import { prefooterItems } from "../data/prefooter.js";
import "./prefooter.css";

const CrumpleCarousel = lazy(() =>
  import("./originkit/CrumpleCarousel.tsx").catch(() => ({
    default: () => null,
  })),
);

export default function Prefooter() {
  const section = useRef(null);
  const [nearby, setNearby] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const showCarousel = useCallback(() => setReady(true), []);
  const keepFallback = useCallback(() => {
    setReady(false);
    setFailed(true);
  }, []);

  useEffect(() => {
    if (!window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearby(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  const openShop = (event) => {
    event.preventDefault();
    navigateShop({
      audience: "Unisex",
      collection: "All clothing",
      query: "",
      entrySearch: "",
      selected: null,
    });
  };

  return (
    <section
      ref={section}
      id="prefooter"
      className="sava-prefooter"
      aria-labelledby="prefooter-title"
    >
      <div className="sava-prefooter-intro">
        <div className="sava-prefooter-copy">
          <h2 id="prefooter-title">your next favourite.</h2>
          <p>Good clothes. Your own way.</p>
        </div>
        <a
          className="holiday-shop-link sava-prefooter-shop"
          href="#shop/Unisex?collection=All%20clothing"
          data-label="shop all"
          onClick={openShop}
        >
          <span>shop all</span>
        </a>
      </div>

      <div className={`sava-prefooter-stage${ready ? " is-ready" : ""}`}>
        <div className="sava-prefooter-fallback" aria-hidden="true">
          {prefooterItems.map((item, index) => (
            <img
              key={item.image}
              src={item.image}
              alt=""
              loading="lazy"
              decoding="async"
              width={index === 1 || index === 4 ? 1000 : 1100}
              height={index === 1 || index === 4 ? 1500 : 1200}
              style={{
                "--piece-angle": `${[-12, 9, -7, 12, -8, 7][index]}deg`,
              }}
            />
          ))}
        </div>
        {nearby && !failed && (
          <div className="sava-prefooter-canvas">
            <Suspense fallback={null}>
              <CrumpleCarousel
                items={prefooterItems}
                background="#111111"
                autoScroll={0.075}
                crease={0.055}
                cardWidth={510}
                cardHeight={680}
                spacing={5}
                look={{ shadow: 0, grain: 0, sheen: 3 }}
                advanced={{ wrinkle: 3, pixelRatio: 1.5 }}
                ariaLabel="Explore the Sava clothing edit. Drag left or right, or use the arrow keys."
                onReady={showCarousel}
                onError={keepFallback}
              />
            </Suspense>
          </div>
        )}
      </div>

      <div className="sava-prefooter-caption">
        <span>Drag to explore</span>
        <span>Make it your own.</span>
      </div>
      <div className="sava-prefooter-wordmark" aria-hidden="true">
        SavaKlodin
      </div>
    </section>
  );
}
