import { usePageState, navigateShop, shopBack } from "../lib/navigation.js";
import ProductListing from "./ProductListing.jsx";
import { useEffect, useState } from "react";
import { Search, ChevronRight, X } from "lucide-react";
import { seasonalProducts } from "../data/seasonal.js";
const audiences = ["Women", "Men", "Plus size", "Unisex"];
const departmentCategories = {
 Women: ["New in", "All clothing", "Dresses", "Tops", "Shirts", "Twofers", "Matching sets", "Jeans", "Trousers", "Knitwear", "Jackets", "Hoodies & sweats", "Accessories", "Sale"],
 Men: ["New in", "All clothing", "Shirts", "T-shirts", "Zip-ups", "Polos", "Jeans", "Trousers", "Shorts", "Matching sets", "Knitwear", "Jackets", "Hoodies & sweats", "Accessories", "Sale"],
 "Plus size": ["New in", "All clothing", "Dresses", "Tops", "Shirts", "Matching sets", "Jeans", "Trousers", "Knitwear", "Jackets", "Sale"],
 Unisex: ["New in", "All clothing", "T-shirts", "Shirts", "Zip-ups", "Knitwear", "Hoodies & sweats", "Matching sets", "Accessories", "Sale"]
};
const marqueeImages = [
  "https://ik.imagekit.io/fqsfbn5ad/final/sava-pexels-20668096.webp",
  "https://ik.imagekit.io/fqsfbn5ad/unnamed.png",
  "https://ik.imagekit.io/fqsfbn5ad/final/sava-neutral-boutique-display.webp",
  "https://ik.imagekit.io/fqsfbn5ad/category-women.png_0be1abd9.png",
  "https://ik.imagekit.io/fqsfbn5ad/final/sava-mannequin-dress-display.webp",
  "https://ik.imagekit.io/fqsfbn5ad/sava-women-linen-set.webp",
];
function ShopMarquee() {
  return <div className="shop-image-marquee" aria-hidden="true">{[0, 1].map(column => <div className="shop-marquee-column" key={column}><div className="shop-marquee-track">{[0, 1].map(copy => <div className="shop-marquee-set" key={copy}>{Array.from({ length: 4 }, (_, row) => <div className="shop-marquee-image" key={row}><img src={marqueeImages[(column * 3 + row) % marqueeImages.length]} alt="" loading="lazy" /></div>)}</div>)}</div></div>)}</div>;
}export default function ShopPage() {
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
  const results = seasonalProducts.filter(product => {
    if (!product.departments?.includes(audience)) return false;
    const text = product.name.toLowerCase();
    const search = query.trim().toLowerCase();
    const matches = !search || text.includes(search);
    const category = !collection || ["All clothing", "New in", "Sale"].includes(collection) || text.includes(collection.toLowerCase().replace(/s$/, "")) || (collection === "Knitwear" && /crewneck|twofer/.test(text));
    return matches && category;
  });
  const choose = name => navigateShop({audience,collection:name,query:"",selected:null});
  return <main className={`shop-page${collection || query ? " has-listing" : ""}`} id="shop">
    <div className="shop-audiences" role="tablist" aria-label="Shop department">{audiences.map(item => <button key={item} role="tab" aria-selected={audience === item} onClick={() => { navigateShop({audience:item,collection:null,query:"",entrySearch:"",selected:null}); }}>{item}</button>)}</div>
    <form className="shop-search" role="search" onSubmit={event => { event.preventDefault(); navigateShop({audience,collection:"All clothing",query:entrySearch,selected:null}); }}><Search size={21} aria-hidden="true" /><input type="search" aria-label="Search clothing" placeholder={`Search ${audience === "Men" ? "men’s" : audience === "Women" ? "women’s" : audience.toLowerCase()} clothing`} value={entrySearch} onChange={event => setEntrySearch(event.target.value)} />{entrySearch && <button type="button" aria-label="Clear search" onClick={() => setEntrySearch("")}><X size={18} /></button>}</form>
    {!collection && !query && <div className="shop-discovery-layout">
      <nav className="shop-category-list" aria-label={`${audience} clothing categories`}>{categories.map(category => <button key={category} onClick={() => choose(category)}><span>{category}</span><ChevronRight size={18} aria-hidden="true" /></button>)}</nav>
      <ShopMarquee />
    </div>}{(collection || query) && <ProductListing key={audience} products={results} title={collection} query={query} setQuery={setQuery} onBack={() => shopBack({collection:null,query:"",selected:null})} />}
  </main>;
}




