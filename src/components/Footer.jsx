import { responsiveImage } from "../lib/imageAssets.js";
import { useState } from "react";
import { navigateShop } from "../lib/navigation.js";

const categoryGroups = [
  [{ label: "Men", audience: "Men" }, { label: "Women", audience: "Women" }, { label: "Unisex", audience: "Unisex" }, { label: "Kids", audience: "Kids" }, { label: "Plus size", audience: "Plus size" }],
  [{ label: "Shirts", audience: "Women", collection: "Shirts" }, { label: "Dresses", audience: "Women", collection: "Dresses" }, { label: "Knitwear", audience: "Unisex", collection: "Knitwear" }, { label: "Trousers", audience: "Women", collection: "Trousers" }, { label: "Zip-ups", audience: "Men", collection: "Zip-ups" }],
];

const pieces = [
  { image: "dress", name: "The evening edit" },
  { image: "shirt", name: "Everyday essentials" },
  { image: "sweatshirt", name: "Off-duty comfort" },
];

export default function Footer() {
  const [selected, setSelected] = useState(0);
  const piece = pieces[selected];
  const move = direction => setSelected(current => (current + direction + pieces.length) % pieces.length);
  return <footer id="footer" className="sava-footer sava-footer-restored">
    <div className="sava-footer-wordmark"><a href="#hero" aria-label="SavaKlodin home">SavaKlodin</a></div>
    <section className="sava-footer-showcase" aria-label="The SavaKlodin edit" aria-roledescription="carousel" onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    }} tabIndex={0}>
      <div className="sava-footer-caption"><span>The SavaKlodin edit</span><span aria-live="polite">{String(selected + 1).padStart(2, "0")} / 03</span></div>
      <img key={piece.image} {...responsiveImage(`/assets/campaigns/components/${piece.image}.png`, "(max-width: 809px) 100vw, 50vw")} alt={piece.name} loading="lazy" decoding="async" />
      <button className="sava-footer-prev holiday-shop-link" data-label="←" type="button" aria-label="Previous piece" onClick={() => move(-1)}><span aria-hidden="true">←</span></button>
      <button className="sava-footer-next holiday-shop-link" data-label="→" type="button" aria-label="Next piece" onClick={() => move(1)}><span aria-hidden="true">→</span></button>
      <div className="sava-footer-showcase-bottom"><span aria-live="polite">{piece.name}</span><div className="sava-footer-dots" aria-label="Choose a piece">{pieces.map((item, index) => <button key={item.image} type="button" aria-label={`Show ${item.name}`} aria-pressed={index === selected} onClick={() => setSelected(index)} />)}</div><a href="#seasonal">Shop the edit</a></div>
    </section>
    <div className="sava-footer-info">
      <nav className="sava-footer-links" aria-label="Footer categories">
        {categoryGroups.map((group, index) => <div key={index}>{group.map(({ label, audience, collection }) => <a key={label} href={`#shop/${encodeURIComponent(audience)}${collection ? `?collection=${encodeURIComponent(collection)}` : ""}`} onClick={event => {
          event.preventDefault();
          navigateShop({ audience, collection: collection || null, query: "", entrySearch: "", selected: null });
        }}>{label}</a>)}</div>)}
      </nav>
      <div className="sava-footer-note"><p>Good clothes. Your own way. The Sava way.</p></div>
    </div>
    <div className="sava-footer-legal"><span>© {new Date().getFullYear()} SavaKlodin</span><a href="#hero">Back to top ↑</a></div>
  </footer>;
}
