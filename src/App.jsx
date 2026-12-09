import EditorialThread from "./components/EditorialThread.jsx";
import StatementMarquee from "./components/StatementMarquee.jsx";
import WishlistPage from "./components/WishlistPage.jsx";
import { installNavigation } from "./lib/navigation.js";
import CartPage from "./components/CartPage.jsx";
import ShopPage from "./components/ShopPage.jsx";
import { RulerCarousel } from "./components/ui/ruler-carousel.jsx";
import CapsuleMenu from "./components/CapsuleMenu.jsx";
import BrandStatement from "./components/BrandStatement.jsx";
import Footer from "./components/Footer.jsx";
import AccessoriesBanner from "./components/AccessoriesBanner.jsx";
import { useEffect, useRef, useState } from "react";
import { SeasonalDrop, ShopCategories } from "./components/ShopSections.jsx";
import EditorialHero from "./components/EditorialHero.jsx";
import { BagButton } from "./components/Bag.jsx";
import Preloader from "./components/Preloader.jsx";
import { outfitHeroProps } from "./data/hero.js";

const links = [
  ["Shop", "#categories"],
  ["New in", "#seasonal"],
  ["Looks", "#outfits"],
];

function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef(null);
  const nav = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggle.current?.focus();
      }
    };
    const outside = (event) => {
      if (!nav.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
    };
  }, [menuOpen]);

  return (
    <header className="site-header">
      <nav
        ref={nav}
        className={`navigation${menuOpen ? " is-open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="navigation-row">
          <a className="wordmark" href="#hero" aria-label="SavaKlodin home">
            SavaKlodin
          </a>
          <div className="desktop-links">
            {links.map(([label, path]) => (
              <a key={label} href={path}>
                {label}
              </a>
            ))}
          </div>
          <div className="navigation-actions">
            <a
              className="icon-button search-link"
              href="#hero"
              aria-label="Search the collection"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="10.8" cy="10.8" r="6.3" />
                <path d="m15.4 15.4 4.1 4.1" />
              </svg>
            </a>
            <BagButton emptyLink="#hero" />
            <button
              ref={toggle}
              className="icon-button menu-toggle"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span className="menu-bar" aria-hidden="true" />
              <span className="menu-bar" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          id="mobile-navigation"
          className="mobile-menu"
          inert={menuOpen ? undefined : ""}
          aria-hidden={!menuOpen}
        >
          <div className="mobile-links">
            {links.map(([label, path]) => (
              <a key={label} href={path} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  useEffect(() => {
    let cancelled=false;
    const loadImage=src=>new Promise(resolve=>{
      const image=new Image();
      const finish=()=>resolve();
      image.onload=()=>image.decode().catch(()=>{}).then(finish);
      image.onerror=finish;
      image.src=src;
    });
    const pageImages=Array.from(document.images);
    const decodedImages=pageImages.map(image=>{
      image.loading="eager";
      return image.decode().catch(()=>{});
    });
    const urls=new Set(pageImages.map(image=>image.currentSrc||image.src).filter(Boolean));
    // Include CSS backgrounds and lazy images without forcing the page to scroll.
    document.querySelectorAll('main *,footer *').forEach(element=>{
      const background=getComputedStyle(element).backgroundImage;
      for(const match of background.matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.add(match[1]);
    });
    const crop=import("./lib/garments/CropRenderer.js").then(({preloadCrop})=>preloadCrop());
    Promise.allSettled([document.fonts.ready,crop,...decodedImages,...Array.from(urls,loadImage)])
      .then(()=>{if(!cancelled)setAssetsReady(true);});
    return()=>{cancelled=true;};
  }, []);
  const [route, setRoute] = useState(location.hash);
  useEffect(() => installNavigation(setRoute), []);
  const isShop = route.startsWith("#shop");
  const isCart = route === "#cart";
  const isWishlist = route === "#wishlist";
  return (
    <>
      {!introDone && <Preloader ready={assetsReady} onComplete={() => setIntroDone(true)} brand="Sava" images={outfitHeroProps.tops.slice(0, 6).map((item) => item.image)} />}
      <CapsuleMenu />
      {isWishlist ? <WishlistPage /> : isCart ? <CartPage /> : isShop ? <ShopPage key={route} /> : <main className="landing-main">
        <EditorialHero ready={introDone} />
        <BrandStatement />
        <StatementMarquee />
        <SeasonalDrop />
        <AccessoriesBanner />
        <ShopCategories />
        <RulerCarousel />
        <EditorialThread />
      </main>}
      {!isCart && !isWishlist && <Footer />}
    </>
  );
}






