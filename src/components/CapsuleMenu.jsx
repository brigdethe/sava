import { responsiveImage } from "../lib/imageAssets.js";
import { ShoppingBag } from "lucide-react";
import MenuLoop from "./MenuLoop.jsx";
import { createNavScrollVisibility } from "../lib/navScrollVisibility.js";
import "./nav-scroll.css";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const links = [["Home", "#hero"], ["Men", "#categories"], ["Women", "#categories"], ["New arrivals", "#seasonal"], ["The holiday edit", "#accessories"], ["Collections", "#categories"], ["SavaKlodin", "#footer"]];

const subcategories = { SavaKlodin: ["Our story", "Contact us", "Track your order", "Customer care", "Shipping & delivery", "Returns & exchanges", "Size guide", "Garment care", "FAQs", "Privacy policy", "Terms & conditions", "Accessibility"], Men: ["Shop all", "T-shirts", "Shirts", "Jeans", "Trousers", "Knitwear", "Jackets", "Matching sets", "Shoes", "Accessories", "Hoodies", "Sweatshirts", "Shorts", "Polos", "Linen", "Activewear", "Loungewear", "Occasion"], Women: ["Shop all", "Dresses", "Tops", "Jeans", "Skirts", "Matching sets", "Knitwear", "Plus size", "Shoes", "Accessories", "Shirts", "Trousers", "Jackets", "Jumpsuits", "Loungewear", "Activewear", "Basics", "Occasion"] };

function NavIcon({ name }) {
  if (name === "bag") return <ShoppingBag size={24} aria-hidden="true" />;
  const paths = {
    home: "m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z",
    shirt: "m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z",
    wishlist: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
    profile: "M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
export default function CapsuleMenu() {
  const [open, setOpen] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  useEffect(() => { if (open) setMediaReady(true); }, [open]);
  const [scrollHidden, setScrollHidden] = useState(false);
  const navigation = useRef(null);
  const [productDock, setProductDock] = useState(null);
  useEffect(() => {
    const update = () => setProductDock(document.getElementById("product-menu-slot"));
    update();
    window.addEventListener("sava-product-dock", update);
    return () => window.removeEventListener("sava-product-dock", update);
  }, []);
  const [submenu, setSubmenu] = useState(null);
  const wasOpen = useRef(false);
  const submenuTitle = useRef(null);
  const audienceButtons = useRef({});
  const back = () => { const previous = submenu; setSubmenu(null); requestAnimationFrame(() => audienceButtons.current[previous]?.focus()); };
  useEffect(() => {
    let frame;
    if (!open) {
      setSubmenu(null);
      if (wasOpen.current) frame = requestAnimationFrame(() => toggle.current?.focus());
    }
    wasOpen.current = open;
    return () => cancelAnimationFrame(frame);
  }, [open]);
  useEffect(() => { if (submenu) submenuTitle.current?.focus(); }, [submenu]);
  const [darkStrip, setDarkStrip] = useState(false);
  useEffect(() => {
    let frame = 0;
    let routeUntil = 0;
    const visibility = createNavScrollVisibility(window.scrollY);
    setScrollHidden(false);
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const focused = navigation.current?.contains(document.activeElement)
          && document.activeElement?.matches(":focus-visible");
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        setScrollHidden(visibility.update(Math.min(window.scrollY, maxY), open || focused || performance.now() < routeUntil));
        const y = 48;
        const sections = [...document.querySelectorAll("main > section, footer")];
        const section = sections.find(item => { const box = item.getBoundingClientRect(); return box.top <= y && box.bottom > y; });
        if (!section) { setDarkStrip(true); return; }
        // Image-led sections are dark; the statement, collections and footer are light.
        if (section.id === "hero" || section.id === "accessories") { setDarkStrip(false); return; }
        const color = getComputedStyle(section).backgroundColor.match(/[\d.]+/g);
        const lightness = color && Number(color[3] ?? 1) > 0 ? .2126 * Number(color[0]) + .7152 * Number(color[1]) + .0722 * Number(color[2]) : 255;
        setDarkStrip(lightness > 140);
      });
    };
    const reset = () => {
      routeUntil = performance.now() + 250;
      visibility.reset(window.scrollY);
      setScrollHidden(false);
      update();
    };
    const focus = () => {
      if (navigation.current?.contains(document.activeElement)) reset();
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("focusin", focus);
    for (const event of ["hashchange", "popstate", "sava-navigation"]) window.addEventListener(event, reset);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("focusin", focus);
      for (const event of ["hashchange", "popstate", "sava-navigation"]) window.removeEventListener(event, reset);
    };
  }, [open]);
  const menuMedia = submenu === "Men" ? { src: "/assets/ecom/shop/category-men.png", caption: "The menswear edit", alt: "Menswear collection" }
    : submenu === "Women" ? { src: "/assets/ecom/shop/category-women.png", caption: "The womenswear edit", alt: "Womenswear collection" }
    : submenu === "SavaKlodin" ? { src: "/assets/ecom/accra-skyline.jpg", caption: "From Accra, to you", alt: "Airport City skyline in Accra, Ghana" }
    : { src: "/assets/ecom/style-reset.png", caption: "Make it your own.", alt: "SavaKlodin editorial collection" };
  const toggle = useRef(null);
  const panel = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const keydown = event => {
      if (event.key === "Escape") { if (submenu) back(); else { setOpen(false); toggle.current?.focus(); } }
      if (event.key !== "Tab") return;
      const items = [toggle.current, ...panel.current.querySelectorAll('a, button:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(item => item && item.getClientRects().length && getComputedStyle(item).visibility !== "hidden");
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    const focusDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
    const focusTimer = setTimeout(() => { if (!submenu) panel.current?.querySelector(".capsule-links a, .capsule-links button")?.focus(); }, focusDelay);
    document.addEventListener("keydown", keydown);
    return () => { clearTimeout(focusTimer); document.documentElement.style.overflow = previous; document.removeEventListener("keydown", keydown); };
  }, [open, submenu]);
  const menuToggle = (<button ref={toggle} className="capsule-toggle" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="capsule-menu-panel" onClick={() => setOpen(value => !value)}>
      <span className="capsule-toggle-icon" aria-hidden="true"><i /><i /></span>
      <span className="capsule-toggle-label"><span>{open ? "Close" : "Menu"}</span></span>
    </button>);
  return <div ref={navigation} className={`capsule-navigation${open ? " is-open" : ""}${darkStrip ? " menu-dark" : ""}${scrollHidden && !open ? " is-scroll-hidden" : ""}`}>
    <a className="capsule-site-logo" href="#hero" aria-label="SavaKlodin home" onClick={() => setOpen(false)}>SavaKlodin</a>
    <div className={`desktop-category-shell${darkStrip ? " strip-dark" : ""}`}>
      <nav className="desktop-category-strip" aria-label="Shop categories">
        {["Men", "Women", "Plus size", "Casual", "New in", "Dresses", "Jeans", "Matching sets", "Tops", "Loungewear", "Jackets", "Knitwear", "Shoes", "Occasion", "Jumpsuits", "Bottoms", "Accessories", "Sale"].map((category, index) => <a key={category} className={`category-priority-${index}`} onClick={() => setOpen(false)} href={category === "New in" ? "#seasonal" : "#categories"}>{category}</a>)}
      </nav>
    </div>
    <div className="capsule-header-actions">
      <a href="#shop" aria-label="Shop clothing" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z" /></svg></a>
      <div className="capsule-bag-icon"><a href="#cart" aria-label="Shopping bag" onClick={()=>setOpen(false)}><ShoppingBag size={22} aria-hidden="true" /></a></div>
      <a className="desktop-extra-icon" href="#wishlist" aria-label="Wishlist" onClick={()=>setOpen(false)}><NavIcon name="wishlist" /></a>
      <button className="desktop-extra-icon" type="button" aria-label="Profile" title="Profile — coming soon" disabled><NavIcon name="profile" /></button>
    {productDock ? createPortal(menuToggle, productDock) : menuToggle}
    </div>

    <div className="capsule-backdrop" aria-hidden="true"><MenuLoop /></div>
    <div ref={panel} id="capsule-menu-panel" className={`capsule-panel${submenu ? " has-submenu" : ""}`} role="dialog" aria-modal={open ? "true" : undefined} aria-label="Site navigation" aria-hidden={!open} inert={open ? undefined : ""}>
      <a className="capsule-brand" href="#hero" onClick={() => setOpen(false)}>SavaKlodin</a>
      <div className="capsule-menu-content">
        <nav aria-label="Main navigation" className="capsule-links">{links.map(([label, href], index) => <div className={`capsule-link-mask${submenu === label ? " is-selected" : ""}`} key={label}>
          {subcategories[label] ? <button ref={node => { audienceButtons.current[label] = node; }} type="button" style={{ "--index": index }} aria-expanded={submenu === label} aria-controls="capsule-submenu" onClick={() => setSubmenu(label)}><span>{label}</span><span className="capsule-submenu-indicator" aria-hidden="true">→</span><small>0{index + 1}</small></button> : <a href={href} style={{ "--index": index }} onClick={() => { setOpen(false); toggle.current?.focus(); }}><span>{label}</span><small>0{index + 1}</small></a>}
        </div>)}</nav>
        <nav id="capsule-submenu" className={`capsule-submenu${submenu ? "" : " is-default"}`} aria-label={submenu ? `${submenu} categories` : "Explore all categories"} key={submenu || "all"}>
          <div ref={submenuTitle} className="capsule-submenu-heading" tabIndex={-1}><button className="capsule-submenu-back" type="button" onClick={back} aria-label={`Back from ${submenu} to main menu`}><span aria-hidden="true">←</span></button><span>{submenu || "Explore the edit"}</span></div>
          <div className="capsule-submenu-items">{(submenu ? subcategories[submenu] : [...new Set([...subcategories.Men, ...subcategories.Women])]).map((category, index) => <a key={category} href={submenu === "SavaKlodin" ? "#footer" : "#categories"} style={{ "--sub-index": index }} onClick={() => { setOpen(false); toggle.current?.focus(); }}>{category}</a>)}</div>
        </nav>
      </div>      <div className="capsule-image">{mediaReady && <img key={menuMedia.src} {...responsiveImage(menuMedia.src, "40vw")} alt={menuMedia.alt} decoding="async" />}<span>{menuMedia.caption}</span>{submenu === "SavaKlodin" && <small className="menu-photo-credit">Photo: Muntaka Chasant / Synth85 · CC BY-SA 4.0</small>}</div>
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation" aria-hidden={!open} inert={open ? undefined : ""}>
      
      <a href="#shop" aria-label="Shop clothing" onClick={() => setOpen(false)}><NavIcon name="shirt" /><span>Shop</span></a>
      <a href="#cart" aria-label="Shopping bag" onClick={()=>setOpen(false)}><NavIcon name="bag" /><span>Bag</span></a>
      <button className="mobile-dock-close" type="button" aria-label="Close menu" onClick={() => { setOpen(false); toggle.current?.focus(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg><span>Close</span></button>
      <a href="#wishlist" aria-label="Wishlist" onClick={()=>setOpen(false)}><NavIcon name="wishlist" /><span>Wishlist</span></a>
      <button type="button" aria-label="Profile" title="Profile — coming soon" disabled><NavIcon name="profile" /><span>Profile</span></button>
    </nav>
      <div className="capsule-bottom"><span>Good clothes. Your own way.</span><a href="#footer" onClick={() => setOpen(false)}>Discover SavaKlodin</a></div>
    </div>

  </div>;
}





























