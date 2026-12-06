import { useEffect, useRef, useState } from "react";
import EditorialHero from "./components/EditorialHero.jsx";
import OutfitHero from "./components/OutfitHero.jsx";
import { BagButton } from "./components/Bag.jsx";
import Preloader from "./components/Preloader.jsx";
import { outfitHeroProps } from "./data/hero.js";

const links = [
  ["Shop", "#outfits"],
  ["New in", "#hero"],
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
  return (
    <>
      <Preloader onComplete={() => setIntroDone(true)} brand="Sava" images={outfitHeroProps.tops.slice(0, 6).map((item) => item.image)} />
      <Navigation />
      <main>
        <EditorialHero ready={introDone} />
        <section id="outfits" className="hero-stage" aria-label="Mix an outfit">
          <OutfitHero backgroundColor="#def7c5" />
        </section>
      </main>
    </>
  );
}
