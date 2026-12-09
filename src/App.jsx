import NextSection from "./components/NextSection.jsx";
import CropShowcase from "./components/CropShowcase.jsx";
import EditorialThread from "./components/EditorialThread.jsx";
import StatementMarquee from "./components/StatementMarquee.jsx";
import { installNavigation } from "./lib/navigation.js";
import CapsuleMenu from "./components/CapsuleMenu.jsx";
import BrandStatement from "./components/BrandStatement.jsx";
import Footer from "./components/Footer.jsx";
import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { SeasonalDrop, ShopCategories } from "./components/ShopSections.jsx";
import EditorialHero from "./components/EditorialHero.jsx";
import Preloader from "./components/Preloader.jsx";
import { outfitHeroProps } from "./data/hero.js";
import { imageAsset } from "./lib/imageAssets.js";
import { createRouteLoader } from "./lib/routeLoader.js";
import { createStartupGate, prepareStartupRoute, startupRoute, waitForStartupImages } from "./lib/startupReadiness.js";

// Keep the later homepage sections saved while the next section is explored.
const SHOW_LOWER_HOME_SECTIONS = false;
const loadRoute = createRouteLoader({
  shop: () => import("./components/ShopPage.jsx"),
  cart: () => import("./components/CartPage.jsx"),
  wishlist: () => import("./components/WishlistPage.jsx"),
});
const ShopPage = lazy(() => loadRoute("shop"));
const CartPage = lazy(() => loadRoute("cart"));
const WishlistPage = lazy(() => loadRoute("wishlist"));
const AccessoriesBanner = lazy(() => import("./components/AccessoriesBanner.jsx"));
const RulerCarousel = lazy(() => import("./components/ui/ruler-carousel.jsx")
  .then(module => ({ default: module.RulerCarousel })));
const reelImages = outfitHeroProps.tops.slice(0, 6).map(item => item.image);
const sceneBackgrounds = {
  "--dressing-room-image": `url("${imageAsset("/assets/final/outfit-dressing-room.webp", 1600)}")`,
  "--dressing-room-mobile-image": `url("${imageAsset("/assets/final/outfit-dressing-room-mobile.webp", 960)}")`,
  "--story-services-image": `url("${imageAsset("/assets/final/sava-neutral-boutique-display.webp", 1600)}")`,
  "--story-services-mobile-image": `url("${imageAsset("/assets/final/sava-neutral-boutique-display.webp", 960)}")`,
  "--story-faq-image": `url("${imageAsset("/assets/final/sava-mannequin-dress-display.webp", 1600)}")`,
  "--story-faq-mobile-image": `url("${imageAsset("/assets/final/sava-mannequin-dress-display.webp", 960)}")`,
};

function RouteLoading({ kind }) {
  return <main aria-busy="true" style={{ minHeight: "100svh", padding: "100px 24px", fontFamily: "var(--font-sava)" }}>
    <p role="status">Loading {kind === "shop" ? "the shop" : kind === "cart" ? "your bag" : "your wishlist"}…</p>
  </main>;
}

class RouteBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main style={{ minHeight: "100svh", padding: "100px 24px", fontFamily: "var(--font-sava)" }}>
      <p role="alert">This page couldn’t load. Refresh to try again.</p>
      <button type="button" onClick={() => location.reload()}>Refresh page</button>
    </main>;
  }
}

function RouteCommit({ navigation, children }) {
  useEffect(() => {
    // A cold chunk can mount after installNavigation's normal restoration frames.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (location.hash === navigation.route) window.scrollTo(0, navigation.scroll ?? 0);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [navigation]);
  return children;
}

export default function App() {
  const introScene = useRef(null);
  const [introDone, setIntroDone] = useState(false);
  const [navigation, setNavigation] = useState(() => ({
    route: location.hash,
    scroll: history.state?.savaScroll,
  }));
  const [readyNavigation, setReadyNavigation] = useState(null);
  const imageCache = useRef(new Map());
  const route = navigation.route;
  const kind = startupRoute(route);

  useEffect(() => installNavigation(hash => {
    const scroll = history.state?.savaScroll;
    setNavigation(current => current.route === hash ? current : { route: hash, scroll });
  }), []);

  useEffect(() => {
    if (introDone) return;
    let disposed = false;
    let frame = 0;
    let waitingForLayout = false;
    let finishLayout;
    const isCurrent = () => !disposed && location.hash === route;
    const gate = createStartupGate(ready => {
      if (isCurrent()) setReadyNavigation(ready ? navigation : null);
    });
    const fonts = Promise.resolve(document.fonts?.ready).catch(() => {});
    const preparation = Promise.allSettled([
      loadRoute(kind),
      prepareStartupRoute(route, {
        fonts,
        preloadCrop: () => import("./lib/garments/CropRenderer.js").then(({ preloadCrop }) => preloadCrop()),
      }),
    ]);

    const collect = () => {
      if (!isCurrent()) return;
      const anchor = kind === "home" ? document.getElementById(route.slice(1)) : null;
      // Prefer the actual viewport and also cover an intended restoration if it
      // has yet to run. Sticky sections are sampled again after the scroll.
      const offset = scrollY === 0
        ? navigation.scroll ?? anchor?.getBoundingClientRect().top ?? 0
        : 0;
      return waitForStartupImages({
        marked: document.querySelectorAll("img[data-startup-image]"),
        page: Array.from(document.querySelectorAll("main img:not([data-startup-skip]), footer img")),
        backgrounds: Array.from(document.querySelectorAll("main [data-startup-background]")),
        viewport: { width: innerWidth, height: innerHeight, offset },
        cache: imageCache.current,
        readBackground: element => getComputedStyle(element).backgroundImage,
        loadBackground: src => {
          const image = new Image();
          image.src = src;
          return image.decode();
        },
      });
    };

    const sample = () => {
      if (waitingForLayout || !isCurrent()) return;
      waitingForLayout = true;
      gate.wait(async () => {
        // A direct commerce link must mount its lazy page before we sample its
        // visible images. Cached home preparation still follows the same frames.
        await preparation;
        if (!isCurrent()) return;
        await new Promise(resolve => {
          finishLayout = resolve;
          frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
              frame = 0;
              waitingForLayout = false;
              resolve();
            });
          });
        });
        const images = collect();
        const afterFonts = document.fonts?.status === "loading" ? fonts.then(collect) : null;
        await Promise.allSettled([images, afterFonts]);
      });
    };
    sample();
    window.addEventListener("scroll", sample, { passive: true });
    window.addEventListener("resize", sample);
    return () => {
      disposed = true;
      gate.dispose();
      cancelAnimationFrame(frame);
      finishLayout?.();
      window.removeEventListener("scroll", sample);
      window.removeEventListener("resize", sample);
    };
  }, [navigation, kind, route, introDone]);
  useEffect(() => {
    const scene = introScene.current;
    if (!scene) return;
    const observer = new ResizeObserver(([entry]) => {
      scene.style.setProperty("--intro-height", `${entry.borderBoxSize?.[0]?.blockSize ?? scene.offsetHeight}px`);
    });
    observer.observe(scene);
    return () => observer.disconnect();
  }, [route]);
  const isCart = kind === "cart";
  const isWishlist = kind === "wishlist";
  return (
    <>
      {!introDone && <Preloader ready={readyNavigation === navigation} onComplete={() => setIntroDone(true)} brand="Sava" images={reelImages} />}
      <CapsuleMenu />
      {kind !== "home" ? <RouteBoundary key={route}>
        <Suspense fallback={<RouteLoading kind={kind} />}>
          <RouteCommit navigation={navigation}>
            {isWishlist ? <WishlistPage /> : isCart ? <CartPage /> : <ShopPage key={route} />}
          </RouteCommit>
        </Suspense>
      </RouteBoundary> : <main className="landing-main" style={sceneBackgrounds}>
        <div ref={introScene} className="landing-intro">
        <EditorialHero ready={introDone} />
        <BrandStatement />
        <StatementMarquee />
        <SeasonalDrop />
        {SHOW_LOWER_HOME_SECTIONS && <Suspense fallback={null}>
          <AccessoriesBanner />
          <ShopCategories />
          <RulerCarousel />
        </Suspense>}
        <EditorialThread />
        </div>
        <NextSection />
        <CropShowcase />
      </main>}
      {!isCart && !isWishlist && <Footer />}
    </>
  );
}






