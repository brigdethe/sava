import SeasonalCrop from "./SeasonalCrop.jsx";
import { useEffect, useState } from "react";

const imagePath = name => (name.startsWith("/") || name.startsWith("https://")) ? name : `/assets/ecom/shop/${name}.png`;
export function SeasonalDrop() {
  return <section id="seasonal" className="seasonal-section" aria-labelledby="seasonal-title">
    <h2 id="seasonal-title" className="seasonal-section-title">Seasonal Drops</h2>
    <div className="seasonal-layout seasonal-image-only">
      <div className="seasonal-feature"><img src="https://ik.imagekit.io/fqsfbn5ad/final/sava-women-cream-editorial.webp?updatedAt=1796623609043" alt="Seasonal collection" loading="lazy" /><div className="seasonal-feature-copy"><h2>Seasonal<br className="seasonal-title-break" /> Drop</h2><a className="shop-button" href="#shop">Shop Now</a></div></div>
      <SeasonalCrop />
    </div>
  </section>;
}
const categories = [
  { id: "men", label: "FOR MEN", title: "Built For Daily Confidence", image: "https://ik.imagekit.io/fqsfbn5ad/unnamed.png", href: "#outfits" },
  { id: "women", label: "FOR WOMEN", title: "Designed For Modern Living", image: "https://ik.imagekit.io/fqsfbn5ad/category-women.png_0be1abd9.png", href: "#outfits" },
  { id: "kids", label: "FOR KIDS", title: "Comfort For Every Adventure", image: "https://ik.imagekit.io/fqsfbn5ad/sava-women-linen-set.webp", href: "#kids-puffer" },
];
export function ShopCategories() {
  const [gridHeight, setGridHeight] = useState(null);
  useEffect(() => {
    const source = document.querySelector(".seasonal-layout");
    if (!source) return;
    const observer = new ResizeObserver(([entry]) => setGridHeight(entry.contentRect.height));
    observer.observe(source);
    return () => observer.disconnect();
  }, []);
  return <section id="categories" className="categories-section" aria-labelledby="categories-title"><h2 id="categories-title">Shop by Categories</h2><div className="categories-grid" style={gridHeight ? { height: gridHeight } : undefined}>{categories.map(category =>
    <article className={`category-card category-${category.id}`} key={category.id}><img src={imagePath(category.image)} alt="" loading="lazy" /><div className="category-copy"><p>{category.label}</p><h3>{category.title}</h3><a className="shop-button shop-button-dark" href={category.href} aria-label={`Shop ${category.id}`} onClick={() => { if (category.id !== "kids") window.dispatchEvent(new CustomEvent("sava-outfit-audience", { detail: category.id })); }}>Shop Now</a></div></article>
  )}</div></section>;
}








