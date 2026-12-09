import { useFavorites } from "../lib/favorites.js";
import { holidayProducts } from "../data/holiday.js";
import { catalogProducts } from "../data/catalog.js";
import { usePageState, navigateShop, shopBack } from "../lib/navigation.js";
import ProductDetail from "./ProductDetail.jsx";
import ListingLoops from "./ListingLoops.jsx";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Search, SlidersHorizontal, Heart, X } from "lucide-react";
import AddToBagControl from "./AddToBagControl.jsx";
import { addToBag } from "./Bag.jsx";
export function ListingCard({ product, onOpen }) {
 const [variant, setVariant] = useState(0);
 const [favorites,toggleFavorite]=useFavorites();
 const saved=favorites.includes(product.id);
 const current=product.variants[variant];
 // Same info row as the holiday deal cards: name and price, then colours, add to bag and wishlist.
 const item={name:`${product.name} — ${current.name}`,price:product.price,image:current.image,imageFilter:current.filter,size:""};
 const add=()=>{addToBag([item],false);return true;};
 return <article className="listing-card"><div className="listing-photo-wrap"><button className="listing-photo" onClick={()=>onOpen(product,variant)} aria-label={`View ${product.name}`}><img src={current.image} alt={`${product.name}, ${current.name}`} loading="lazy" style={{filter:current.filter||"none"}} /></button></div>
  <div className="holiday-product-info listing-card-info">
   <div className="holiday-product-heading"><h3 title={product.name}><button className="listing-product-link" onClick={()=>onOpen(product,variant)}>{product.name}</button></h3><strong>₵{product.price}{product.originalPrice>product.price&&<del>₵{product.originalPrice}</del>}</strong></div>
   <div className="holiday-product-options"><div className="holiday-product-colors" role="group" aria-label={`${product.name} colors`}>
    {product.variants.map((color,index)=><button key={color.name} type="button" title={color.name} aria-label={`${product.name} in ${color.name}`} aria-pressed={index===variant} onClick={()=>setVariant(index)} style={{"--swatch":color.color}} />)}
   </div><div className="holiday-product-actions">
    <AddToBagControl item={item} onAdd={add} />
    <button type="button" className="holiday-product-save" aria-label={`${saved?"Remove":"Save"} ${product.name} ${saved?"from":"to"} wishlist`} aria-pressed={saved} onClick={()=>toggleFavorite(product.id)}><Heart size={19} fill={saved?"currentColor":"none"} /></button>
   </div></div>
  </div>
 </article>;
}
export default function ProductListing({ products, title, query, setQuery, onBack }) {
 const [selected,setSelected]=usePageState("selected", () => {
 const params=new URLSearchParams(location.hash.split("?")[1]);
 const product=[...catalogProducts,...holidayProducts].find(item=>item.id===params.get("product"));
 return product?{product,variant:Math.max(0,Math.min(product.variants.length-1,Number(params.get("variant"))||0))}:null;
});
 const [mobile,setMobile]=useState(()=>matchMedia("(max-width:809px)").matches);

 const [columns,setColumns]=usePageState("columns",null);
 const [sort,setSort]=usePageState("sort","featured");
 const [category,setCategory]=usePageState("category","");
 const [color,setColor]=usePageState("color","");
 const [maxPrice,setMaxPrice]=usePageState("maxPrice","");
 const [minPrice,setMinPrice]=usePageState("minPrice",0);
 const dialog=useRef(null), search=useRef(null);
 useEffect(()=>{ const media=matchMedia("(max-width:809px)"); const update=()=>{setMobile(media.matches);};media.addEventListener("change",update);return()=>media.removeEventListener("change",update); },[]);
 const colors=[...new Set(products.flatMap(p=>p.variants.map(v=>v.name)))];
 const categoryOf=p=>p.category || (p.name.includes("Zip") ? "Zip-ups" : p.name.includes("Twofer") ? "Twofers" : p.name.includes("Shirt") ? "Shirts" : "Knitwear");
 const categories=[...new Set(products.map(categoryOf))];
 const priceCeiling=Math.max(25,Math.ceil(Math.max(0,...products.map(p=>p.price))/25)*25);
 const upper=maxPrice==="" ? priceCeiling : Number(maxPrice);
 const bins=Array.from({length:20},(_,i)=>products.filter(p=>Math.min(19,Math.floor(p.price/priceCeiling*20))===i).length);
 const tallest=Math.max(1,...bins);
 const shown=products.filter(p=>(!category || categoryOf(p)===category) && (p.price>=minPrice && p.price<=upper) && (!color || p.variants.some(v=>v.name===color))).sort((a,b)=>sort==="low" ? a.price-b.price : sort==="high" ? b.price-a.price : 0);
 const defaultColumns=mobile?2:3;
 // Mobile offers 1–3 columns, desktop 3–5; a choice made at the other size falls back to the default.
 const gridColumns=columns&&(mobile?columns<=3:columns>=3)?columns:defaultColumns;
 const counts=categories.map(name=>[name,products.filter(p=>categoryOf(p)===name).length]);
 const audience=decodeURIComponent(location.hash.split("/")[1]?.split("?")[0]||"Women");
 const promoTarget=title==="New in"?"All clothing":"New in";
 const promo=<a className="listing-promo" href={`#shop/${audience}?collection=${encodeURIComponent(promoTarget)}`} onClick={e=>{e.preventDefault();navigateShop({audience,collection:promoTarget,query:"",selected:null});}}><img src="/assets/final/sava-women-cream-editorial.webp" alt="" loading="lazy" decoding="async"/><span><small>The SavaKlodin edit</small><strong>Explore {promoTarget.toLowerCase()}</strong></span></a>;
 // The promo tile sits after the first full row (after card 2 when there is one column).
 const promoAfter=gridColumns===1?1:gridColumns-1;
 if(selected) return <ProductDetail key={selected.product.id} product={selected.product} initialVariant={selected.variant} onBack={()=>shopBack({selected:null})} />;
 return <section className="product-listing" aria-label="Product listing">
  <div className="listing-topbar"><div className="listing-header"><button onClick={onBack} aria-label="Back to categories"><ArrowLeft size={20}/></button><h1>{title || "All clothing"}</h1></div>
  <div className="listing-toolbar"><div className="listing-search"><Search size={17}/><input ref={search} type="search" aria-label="Search this collection" placeholder="Search this collection" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="listing-filter" onClick={event=>{
 const box=event.currentTarget.getBoundingClientRect();
 const inset=window.innerWidth<=809?6:8;
 const popup=dialog.current;
 const top=Math.max(inset,box.top);
 const width=Math.min(620,window.innerWidth-inset*2);
 const left=Math.max(inset,Math.min(box.right-width,window.innerWidth-width-inset));
 popup.style.top=`${top}px`;
 popup.style.left=`${left}px`;
 popup.style.width=`${width}px`;
 popup.style.maxHeight=`calc(100dvh - ${top+inset}px)`;
 popup.style.setProperty("--filter-origin-left",`${Math.max(0,box.left-left)}px`);
 popup.style.setProperty("--filter-origin-right",`${Math.max(0,left+width-box.right)}px`);
 popup.style.setProperty("--filter-button-height",`${box.height}px`); popup.showModal();
}}><SlidersHorizontal size={17}/><span>Filter{category || color || maxPrice || minPrice ? " •" : ""}</span></button><div className="listing-density" role="group" aria-label="Product grid columns">{[1,2,3].map(n=><button key={n} type="button" aria-label={`${n} column${n>1?"s":""}`} aria-pressed={gridColumns===n} onClick={()=>setColumns(n)}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{Array.from({length:n},(_,i)=><rect key={i} x={1.5+i*(13.4/n)} y="2" width={13.4/n-1.2} height="12" rx="1.2"/>)}</svg></button>)}</div><span className="listing-count">{shown.length} items</span></div></div>
  <div className="listing-chips" role="group" aria-label="Categories"><button type="button" aria-pressed={!category} onClick={()=>setCategory("")}>All<sup>{products.length}</sup></button>{counts.map(([name,n])=><button key={name} type="button" aria-pressed={category===name} onClick={()=>setCategory(category===name?"":name)}>{name}<sup>{n}</sup></button>)}</div>
  {shown.length ? <div className={`listing-grid listing-grid--loops cols-${gridColumns}`} style={{"--listing-columns":gridColumns}}><ListingLoops />{shown.map((p,i)=>[<ListingCard onOpen={(product,variant)=>{navigateShop({selected:{product,variant}});}} key={p.id} product={p}/>, i===promoAfter&&shown.length>promoAfter+1&&<div className="listing-promo-slot" key="promo">{promo}</div>])}{shown.length<=promoAfter+1&&<div className="listing-promo-slot" key="promo">{promo}</div>}</div> : <div className="listing-empty"><img src="/assets/YiUnZTXr74PD1drE1Th6MZvyUj4.png" alt="" /><h2>{products.length ? "Nothing matches just yet." : "A little refresh is on the way."}</h2><p>{products.length ? "Try another search or adjust your filters." : "We’re restocking this collection. Check back soon."}</p></div>}
  <dialog ref={dialog} className="listing-filter-dialog" aria-labelledby="filter-sheet-title" onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
   <div className="listing-filter-content">
    <div className="listing-filter-heading"><h2 id="filter-sheet-title">Filter & sort</h2><button aria-label="Close filters" onClick={()=>dialog.current.close()}><X size={22}/></button></div>
    <div className="filter-sheet-scroll">
     <details open className="filter-group filter-grid-view"><summary>Grid view</summary><div className="filter-grid-options" role="group" aria-label="Product grid columns">{(mobile ? [1,2,3] : [3,4,5]).map(n=><button key={n} type="button" aria-label={`${n} column${n>1?"s":""}`} aria-pressed={gridColumns===n} onClick={()=>setColumns(n)}><svg viewBox="0 0 36 24" width="36" height="24" aria-hidden="true">{Array.from({length:n*2},(_,i)=><rect key={i} x={2+(i%n)*(32/n)} y={2+Math.floor(i/n)*11} width={32/n-2} height="9" rx=".5" fill="currentColor"/>)}</svg></button>)}</div></details>
     <details open className="filter-group"><summary>Sort</summary><div className="filter-chips">{[["featured","Featured"],["low","Price: low to high"],["high","Price: high to low"]].map(([value,label])=><button key={value} aria-pressed={sort===value} onClick={()=>setSort(value)}>{label}</button>)}</div></details>
     <details open className="filter-group"><summary>Category</summary><div className="filter-chips">{categories.map(value=><button key={value} aria-pressed={category===value} onClick={()=>setCategory(category===value ? "" : value)}>{value}</button>)}</div></details>
     <details open className="filter-group"><summary>Colors</summary><div className="filter-chips">{colors.map(value=><button key={value} aria-pressed={color===value} onClick={()=>setColor(color===value ? "" : value)}><i style={{background:products.flatMap(p=>p.variants).find(v=>v.name===value)?.color}}/>{value}</button>)}</div></details>
     <details open className="filter-group"><summary>Price</summary>
      <div className="sava-price-range">
       <div className="price-histogram" aria-hidden="true">{bins.map((amount,index)=><i key={index} style={{height:`${amount ? 15+amount/tallest*85 : 3}%`,opacity:index/20*priceCeiling>=minPrice && index/20*priceCeiling<=upper ? 1:.2}} />)}</div>
       <div className="price-range-controls" style={{"--range-start":`${minPrice/priceCeiling*100}%`, "--range-end":`${upper/priceCeiling*100}%`}}>
        <div className="price-range-rail"/><input type="range" min="0" max={priceCeiling} step="1" value={minPrice} aria-label="Minimum price in cedis" onChange={e=>setMinPrice(Math.min(Number(e.target.value),upper-1))}/>
        <input type="range" min="0" max={priceCeiling} step="1" value={upper} aria-label="Maximum price in cedis" onChange={e=>setMaxPrice(String(Math.max(Number(e.target.value),minPrice+1)))}/>
       </div>
       <div className="price-range-values"><span>Minimum <strong>₵{minPrice}</strong></span><span>Maximum <strong>₵{upper}</strong></span></div>
      </div>
     </details>
    </div>
    <div className="listing-filter-actions"><button disabled={!color&&!category&&!maxPrice&&!minPrice&&sort==="featured"} onClick={()=>{setColor("");setCategory("");setMaxPrice("");setMinPrice(0);setSort("featured");}}>Clear</button><button onClick={()=>dialog.current.close()}>Show {shown.length} results</button></div>
   </div>
  </dialog> </section>;
}







