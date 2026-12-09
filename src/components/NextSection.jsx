import { responsiveImage } from "../lib/imageAssets.js";
import { Heart } from "lucide-react";
import { useRef, useState } from "react";
import { useFavorites } from "../lib/favorites.js";
import { holidayProducts } from "../data/holiday.js";
import { usePageState } from "../lib/navigation.js";
import { addToBag } from "./Bag.jsx";
import AddToBagControl from "./AddToBagControl.jsx";
import { ShopCategories } from "./ShopSections.jsx";
import { useScrollEntrance } from "../lib/useScrollEntrance.js";
import ScrollBursts from "./ScrollBursts.jsx";
import StatueDoodles from "./StatueDoodles.jsx";
import StatementMarquee from "./StatementMarquee.jsx";

const measureHolidayBoundary = host => {
  host.style.setProperty("--holiday-primary-height", `${host.querySelector(".next-section").offsetHeight}px`);
  host.style.setProperty("--shopping-scenes-height", `${host.offsetHeight}px`);
};

function HolidayProduct({ product }) {
  const [variant, setVariant] = usePageState(`${product.id}-variant`, 0);
  const [favorites, toggleFavorite] = useFavorites();
  const saved = favorites.includes(product.id);
  const current = product.variants[variant] || product.variants[0];
  const item = {name:`${product.name} — ${current.name}`, price:product.price, image:product.image, imageFilter:current.filter, size:""};
  const add = () => { addToBag([item], false); return true; };
  return <article className={`holiday-product-tile holiday-product-card holiday-product-${product.position}`} role="listitem" aria-label={product.name}>
    <div className="holiday-product-art"><img {...responsiveImage(product.image, "(max-width: 809px) 50vw, 32vw")} alt={`${product.name} in ${current.name}`} loading="lazy" decoding="async" style={{filter:current.filter}} /></div>
    <div className="holiday-product-info">
      <div className="holiday-product-heading"><h3>{product.name}</h3><strong>₵{product.price}</strong></div>
      <div className="holiday-product-options"><div className="holiday-product-colors" role="group" aria-label={`${product.name} colors`}>
        {product.variants.map((color,index) => <button key={color.name} type="button" title={color.name} aria-label={`${product.name} in ${color.name}`} aria-pressed={index===variant} onClick={() => setVariant(index)} style={{"--swatch":color.color}} />)}
      </div><div className="holiday-product-actions">
        <AddToBagControl item={item} onAdd={add} />
        <button type="button" className="holiday-product-save" aria-label={`${saved?"Remove":"Save"} ${product.name} ${saved?"from":"to"} wishlist`} aria-pressed={saved} onClick={()=>toggleFavorite(product.id)}><Heart size={19} fill={saved?"currentColor":"none"} /></button>
      </div></div>
    </div>
  </article>;
}

export default function NextSection() {
  const scene = useRef(null);
  const statue = useRef(null);
  const [shareStatus, setShareStatus] = useState("");
  const [shareFallback, setShareFallback] = useState("");
  useScrollEntrance({imageRef:statue,hostRef:scene,baseY:-130,scale:1.11,onMeasure:measureHolidayBoundary});
  const shareSava = async () => {
    const url = new URL("/#hero", window.location.href).href;
    setShareStatus(""); setShareFallback("");
    try {
      if (navigator.share) await navigator.share({ title:"SavaKlodin", text:"Good clothes. Your own way.", url });
      else { await navigator.clipboard.writeText(url); setShareStatus("Sava link copied."); }
    } catch (error) {
      if (error.name !== "AbortError") { setShareStatus("Copy this link to share Sava:"); setShareFallback(url); }
    }
  };
  return <div ref={scene} className="next-section-reveal">
    <ScrollBursts />
    <section className="next-section" aria-labelledby="holiday-edit-title">
      <h2 id="holiday-edit-title" className="holiday-edit-title">holiday <span data-loop-word="deals">deals</span></h2>
      <div className="holiday-product-grid" role="list" aria-label="Holiday clothing edit">
        {holidayProducts.map(product => <HolidayProduct key={product.id} product={product} />)}
        <div className="holiday-product-tile holiday-product-4 holiday-shop-tile" role="listitem">
          <a className="holiday-shop-link" href="#shop" aria-label="Shop all" data-label="shop all"><span aria-hidden="true">shop all</span></a>
          <button type="button" className="holiday-shop-link" aria-label="Share Sava" data-label="share sava" onClick={shareSava}><span aria-hidden="true">share sava</span></button>
          <div className="holiday-share-status" role="status">{shareStatus}{shareFallback && <a href={shareFallback}>{shareFallback}</a>}</div>
        </div>
      </div>
    </section>
    <div className="holiday-followup-section"><ShopCategories editorial /><StatementMarquee /></div>
    <img ref={statue} className="holiday-edit-image" {...responsiveImage("https://ik.imagekit.io/fqsfbn5ad/final/christmas.webp", "(max-width: 809px) 85vw, 50vw")} alt="Classical statue wearing a Santa hat and black sunglasses" width="864" height="1152" decoding="async" />
    <StatueDoodles imageRef={statue} variant="christmas" />
  </div>;
}
