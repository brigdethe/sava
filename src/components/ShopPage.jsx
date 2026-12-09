import { usePageState, navigateShop, shopBack } from "../lib/navigation.js";
import ProductListing from "./ProductListing.jsx";
import { useEffect, useState } from "react";
import { Search, ChevronRight, X } from "lucide-react";
import { catalogProducts } from "../data/catalog.js";
const audiences = ["Women", "Men", "Plus size", "Unisex", "Kids"];
const departmentCategories = {
 Kids: ["New in", "All clothing", "T-shirts", "Shirts", "Trousers", "Shorts", "Knitwear", "Jackets", "Hoodies & sweats", "Accessories", "Sale"],
 Women: ["New in", "All clothing", "Dresses", "Tops", "Shirts", "Twofers", "Matching sets", "Jeans", "Trousers", "Knitwear", "Jackets", "Hoodies & sweats", "Accessories", "Sale"],
 Men: ["New in", "All clothing", "Shirts", "T-shirts", "Zip-ups", "Polos", "Jeans", "Trousers", "Shorts", "Matching sets", "Knitwear", "Jackets", "Hoodies & sweats", "Accessories", "Sale"],
 "Plus size": ["New in", "All clothing", "Dresses", "Tops", "Shirts", "Matching sets", "Jeans", "Trousers", "Knitwear", "Jackets", "Sale"],
 Unisex: ["New in", "All clothing", "T-shirts", "Shirts", "Zip-ups", "Knitwear", "Hoodies & sweats", "Matching sets", "Accessories", "Sale"]
};
// One photo per category for the desktop preview. Cutouts sit whole on grey; photos fill the frame.
const categoryPhotos = {
  "New in": { src: "/assets/final/sava-women-cream-editorial.webp" },
  "All clothing": { src: "/assets/final/sava-neutral-boutique-display.webp" },
  Dresses: { src: "/assets/final/sava-evening-dress.webp" },
  Tops: { src: "/assets/final/category-women.webp", cutout: true },
  Shirts: { src: "/assets/final/holiday-white-shirt.webp" },
  "T-shirts": { src: "/assets/final/holiday-cutout-tee.webp", cutout: true },
  Twofers: { src: "/assets/final/sava-mannequin-women-twofer-lilac.webp" },
  "Matching sets": { src: "/assets/final/sava-women-linen-set.webp", cutout: true },
  Jeans: { src: "/assets/final/holiday-denim.webp" },
  Trousers: { src: "/assets/final/holiday-cutout-trousers.webp", cutout: true },
  Shorts: { src: "/assets/final/sava-summer-dress-mannequins.webp" },
  Knitwear: { src: "/assets/final/holiday-cream-knit.webp" },
  Jackets: { src: "/assets/final/pexels-blackben-35050037.png", cutout: true },
  "Zip-ups": { src: "/assets/final/sava-mannequin-navy-zip-up.webp" },
  Polos: { src: "/assets/final/sava-mannequin-forest-crewneck.webp" },
  "Hoodies & sweats": { src: "/assets/final/sava-pexels-41068464.webp", cutout: true },
  Accessories: { src: "/assets/final/sava-paper-bag-shirts.webp", cutout: true },
  Sale: { src: "/assets/final/sava-pexels-20668096.webp" },
};
function CategoryPreview({ categories, shown, audience, onChoose }) {
  // Desktop only: fetch every photo up front so a hover never shows an empty frame.
  const [desktop] = useState(() => matchMedia("(min-width:810px)").matches);
  return <aside className="shop-category-preview" aria-hidden="true">
    {categories.map(category => {
      const photo = categoryPhotos[category] || categoryPhotos["All clothing"];
      return <img key={category} src={photo.src} alt="" loading={desktop ? "eager" : "lazy"} decoding="async" data-startup-skip={shown === category ? undefined : ""} className={`${photo.cutout ? "is-cutout" : ""}${shown === category ? " is-shown" : ""}`} />;
    })}
    <div className="shop-category-preview-copy">
      <p>{audience}</p>
      <h2>{shown}</h2>
      <button type="button" tabIndex={-1} onClick={() => onChoose(shown)}>Shop {shown.toLowerCase()}<ChevronRight size={16} aria-hidden="true" /></button>
    </div>
  </aside>;
}
export default function ShopPage() {
  const initial = decodeURIComponent(location.hash.split("/")[1]?.split("?")[0] || "Women");
  const [audience, setAudience] = usePageState("audience", audiences.find(item => item.toLowerCase() === initial.toLowerCase()) || "Women");
  const [query, setQuery] = usePageState("query", new URLSearchParams(location.hash.split("?")[1]).get("q") || "");
  const [entrySearch, setEntrySearch] = usePageState("entrySearch", "");
  const [collection, setCollection] = usePageState("collection", new URLSearchParams(location.hash.split("?")[1]).get("collection"));
  useEffect(() => {
    document.body.classList.toggle("product-listing-active", Boolean(collection || query));
    return () => document.body.classList.remove("product-listing-active");
  }, [collection, query]);
  const categories = departmentCategories[audience];
  const results = catalogProducts.filter(product => {
    if (!product.departments?.includes(audience)) return false;
    const text = product.name.toLowerCase();
    const search = query.trim().toLowerCase();
    const matches = !search || text.includes(search);
    const category = !collection || ["All clothing", "New in"].includes(collection) || (collection === "Sale" ? product.originalPrice > product.price : product.category ? product.category === collection : text.includes(collection.toLowerCase().replace(/s$/, "")) || (collection === "Knitwear" && /crewneck|twofer/.test(text)));
    return matches && category;
  });
  // Desktop: the hovered or focused category shows in the big preview; otherwise the first one.
  const [preview, setPreview] = useState(null);
  const shown = categories.includes(preview) ? preview : categories[0];
  const choose = name => navigateShop({audience,collection:name,query:"",selected:null});
  return <main className={`shop-page${collection || query ? " has-listing" : ""}`} id="shop">
    <div className="shop-audiences" role="tablist" aria-label="Shop department">{audiences.map(item => <button key={item} role="tab" aria-selected={audience === item} onClick={() => { navigateShop({audience:item,collection:null,query:"",entrySearch:"",selected:null}); }}>{item}</button>)}</div>
    <form className="shop-search" role="search" onSubmit={event => { event.preventDefault(); navigateShop({audience,collection:"All clothing",query:entrySearch,selected:null}); }}><Search size={21} aria-hidden="true" /><input type="search" aria-label="Search clothing" placeholder={`Search ${audience === "Men" ? "men’s" : audience === "Women" ? "women’s" : audience.toLowerCase()} clothing`} value={entrySearch} onChange={event => setEntrySearch(event.target.value)} />{entrySearch && <button type="button" aria-label="Clear search" onClick={() => setEntrySearch("")}><X size={18} /></button>}</form>
    {!collection && !query && <div className="shop-discovery-layout">
      <nav className="shop-category-list" aria-label={`${audience} clothing categories`} onMouseLeave={() => setPreview(null)}>{categories.map(category => <button key={category} className={shown === category ? "is-previewed" : undefined} onClick={() => choose(category)} onMouseEnter={() => setPreview(category)} onFocus={() => setPreview(category)}><img className={`shop-category-thumb${categoryPhotos[category]?.cutout ? " is-cutout" : ""}`} src={(categoryPhotos[category] || categoryPhotos["All clothing"]).src} alt="" loading="lazy" decoding="async" /><span>{category}</span><ChevronRight size={18} aria-hidden="true" /></button>)}</nav>
      <CategoryPreview categories={categories} shown={shown} audience={audience} onChoose={choose} />
    </div>}{(collection || query) && <ProductListing key={audience} products={results} title={collection} query={query} setQuery={setQuery} onBack={() => shopBack({collection:null,query:"",selected:null})} />}
  </main>;
}




