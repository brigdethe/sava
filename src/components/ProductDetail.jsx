import { useFavorites } from "../lib/favorites.js";
import { usePageState, navigateShop } from "../lib/navigation.js";
import { catalogProducts } from "../data/catalog.js";
import AddToBagControl from "./AddToBagControl.jsx";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Heart, X, Search, ShoppingBag, Truck, PackageCheck, Share } from "lucide-react";
import { addToBag } from "./Bag.jsx";
const sizes = ["XS", "S", "M", "L", "XL", "XXL"];

// Fit written as plain facts, the way design-led labels do it (model height, size worn, how it sits).
const fitNotes = {
 "Shirts": "Relaxed through the body with a straight hem. Take your usual size.",
 "T-shirts": "Boxy cut with dropped shoulders. Size down for a closer fit.",
 "Knitwear": "Soft, easy fit that sits at the hip. Take your usual size.",
 "Zip-ups": "Regular fit with room to layer. Take your usual size.",
 "Dresses": "Skims the body and falls below the knee. True to size.",
 "Jeans": "High rise with a straight leg. True to waist size.",
 "Trousers": "Mid rise, wide through the leg. True to size.",
 "Jackets": "Cut to wear over knitwear. Take your usual size.",
};
const fitFor = product => fitNotes[product.category] || (/zip/i.test(product.name) ? fitNotes["Zip-ups"] : /shirt/i.test(product.name) ? fitNotes["Shirts"] : "Easy, relaxed fit. Take your usual size.");

// Two pieces to wear it with: same department, a different category, picked the same way each time.
function styledWith(product) {
 const department = product.departments?.[0];
 const pool = catalogProducts.filter(p => p.id !== product.id && (!department || p.departments?.includes(department)) && (!product.category || p.category !== product.category));
 const seed = [...product.id].reduce((n, c) => n + c.charCodeAt(0), 0);
 return pool.length ? [pool[seed % pool.length], pool[(seed * 7 + 3) % pool.length]].filter((p, i, a) => a.indexOf(p) === i) : [];
}

export default function ProductDetail({ product, initialVariant = 0, onBack }) {
 const [variant,setVariant]=usePageState(`product-${product.id}-variant`,initialVariant), [size,setSize]=usePageState(`product-${product.id}-size`,""), [message,setMessage]=useState(""), [zoom,setZoom]=useState(null), [shot,setShot]=useState(0);
 const [favorites,toggleFavorite]=useFavorites();
 const saved=favorites.includes(product.id);
 const stack=useRef(null);
 const current=product.variants[variant];
 const imageOf=v=>v.image||product.image;
 // The stack: every colourway's photo, plus a close-up crop of the chosen colour after the first.
 const shots=[{variant:0,detail:false},{variant,detail:true},...product.variants.slice(1).map((v,i)=>({variant:i+1,detail:false}))];
 const chooseColor=i=>{setVariant(i);setMessage("");const index=i===0?0:i+1;stack.current?.children[index]?.scrollIntoView({behavior:"smooth",block:"start"});};
 useEffect(()=>{document.body.classList.add("product-detail-active");
 window.scrollTo({top:0,behavior:"instant"});
 window.dispatchEvent(new Event("sava-product-dock"));
 return()=>{document.body.classList.remove("product-detail-active");queueMicrotask(()=>window.dispatchEvent(new Event("sava-product-dock")));};},[]);
 // Counter: the photo nearest the middle of the screen.
 useEffect(()=>{let frame=0;const measure=()=>{frame=0;const figures=[...(stack.current?.children||[])],mid=innerHeight*.45;let best=0,gap=Infinity;figures.forEach((f,i)=>{const r=f.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-mid);if(d<gap){gap=d;best=i;}});setShot(best);};const onScroll=()=>{if(!frame)frame=requestAnimationFrame(measure);};addEventListener("scroll",onScroll,{passive:true});measure();return()=>{removeEventListener("scroll",onScroll);cancelAnimationFrame(frame);};},[product.id,shots.length]);
 const favorite=()=>toggleFavorite(product.id);
 const share=async()=>{try { const data={title:product.name,text:`${product.name} — ₵${product.price}`,url:location.href}; if(navigator.share)await navigator.share(data); else {await navigator.clipboard.writeText(`${data.text} ${data.url}`);setMessage("Link copied.");} }catch(error){if(error.name!=="AbortError")setMessage("Sharing is unavailable in this browser.");}};
 const buy=()=>{if(!size){setMessage("Choose a size first.");return;}setMessage("Checkout is not connected yet.");};
 const add=()=>{if(!size){setMessage("Choose a size first.");return;}addToBag([{name:`${product.name} — ${current.name}`,price:product.price,size,image:imageOf(current),imageFilter:current.filter}],false);setMessage("");return true;};
 const sizeButtons=(product.sizes||sizes).map(value=><button key={value} type="button" aria-pressed={size===value} onClick={()=>{setSize(value);setMessage("");}}>{value}</button>);
 const pairs=styledWith(product);
 // Open a paired piece inside the same listing (keep the collection so the product page can render).
 const openPair=p=>{const params=new URLSearchParams(location.hash.split("?")[1]);navigateShop({audience:decodeURIComponent(location.hash.split("/")[1]?.split("?")[0]||"Women"),collection:params.get("collection")||"All clothing",selected:{product:p,variant:0}});};
 return <section className="product-detail pd-editorial" aria-label={product.name}>
  <div className="pd-topbar"><button onClick={onBack} aria-label="Back to products"><ArrowLeft size={21}/></button><form className="pd-search" onSubmit={e=>{e.preventDefault();onBack();}}><Search size={17}/><input aria-label="Search clothing" placeholder="Search clothing"/></form><a href="#cart" aria-label="Shopping bag"><ShoppingBag size={21}/></a></div>
  <div className="pd-layout">
   <div className="pd-stack-wrap">
    <div className="pd-counter" aria-hidden="true">{String(shot+1).padStart(2,"0")} / {String(shots.length).padStart(2,"0")}</div>
    <div className="pd-stack" ref={stack}>{shots.map((s,i)=>{const v=product.variants[s.variant];return <figure key={`${s.variant}-${s.detail}`} className={`pd-shot${s.detail?" is-detail":""}`}>
     <button type="button" onClick={()=>setZoom(s.variant)} aria-label={`Enlarge ${product.name} in ${v.name}`}><img src={imageOf(v)} alt={`${product.name} in ${v.name}${s.detail?", close-up":""}`} loading={i<2?"eager":"lazy"} decoding="async" style={{filter:v.filter||"none"}}/></button>
     {i===0&&<figcaption className="pd-hero-title"><span>{product.category||"SavaKlodin"}</span><strong>{product.name}</strong></figcaption>}
     {s.detail&&<figcaption className="pd-shot-label">Detail — {v.name}</figcaption>}
    </figure>;})}</div>
   </div>
   <div className="pd-info">
    <div className="pd-heading"><h1>{product.name}</h1><button onClick={favorite} aria-label={saved?"Remove from wishlist":"Save to wishlist"} aria-pressed={saved}><Heart size={22} fill={saved?"currentColor":"none"}/></button></div>
    <div className="pd-price-row"><p>₵{product.price} {product.originalPrice>product.price&&<del>₵{product.originalPrice}</del>}</p>{product.discount>0&&<span>−{product.discount}%</span>}</div>
    <fieldset className="pd-options"><legend>Colour <span>{current.name}</span></legend><div className="pd-colourways">{product.variants.map((v,i)=><button key={v.name} type="button" title={v.name} aria-label={v.name} aria-pressed={i===variant} onClick={()=>chooseColor(i)}><img src={imageOf(v)} alt="" style={{filter:v.filter||"none"}}/></button>)}</div></fieldset>
    <fieldset className="pd-options pd-info-sizes"><legend>Size <span>{size||"Select a size"}</span></legend><div className="pd-sizes">{sizeButtons}</div></fieldset>
    <p className="pd-fit"><strong>Fit</strong> {fitFor(product)} Model is 178cm and wears size M.</p>
    <div className="pd-accordions">
     <details open><summary>Details</summary><p>{product.description||`${product.name} in ${current.name.toLowerCase()}. Cut for everyday wear and made to be worn often.`}</p></details>
     <details><summary>Fabric &amp; care</summary><p>Breathable natural-blend fabric. Wash cold inside out, dry flat in the shade, iron on low.</p></details>
     <details><summary>Delivery &amp; returns</summary><div className="pd-delivery"><p><Truck size={18}/><span>Delivery across Ghana, options at checkout</span></p><p><PackageCheck size={18}/><span>Free returns within 14 days</span></p></div></details>
    </div>
    {pairs.length>0&&<div className="pd-styled"><h2>Styled with</h2><div className="pd-styled-row">{pairs.map(p=><button key={p.id} type="button" onClick={()=>openPair(p)}><img src={imageOf(p.variants[0])} alt="" loading="lazy" decoding="async" style={{filter:p.variants[0].filter||"none"}}/><span>{p.name}</span><strong>₵{p.price}</strong></button>)}</div></div>}
   </div>
  </div>
  <div className="pd-purchase">
   <div className="pd-bar-sizes" role="group" aria-label="Size">{sizeButtons}<span className="pd-bar-price">₵{product.price}</span></div>
   <div className="pd-feedback" role="status">{message}</div>
   <div className="pd-purchase-row"><button className="pd-share" onClick={share} aria-label="Share product"><Share size={19}/></button><button className="pd-buy" onClick={buy}>Buy now</button><div className="pd-menu-space" id="product-menu-slot"/><AddToBagControl item={{name:`${product.name} — ${current.name}`,size}} onAdd={add}/><button className="pd-save" onClick={favorite} aria-label={saved?"Remove from wishlist":"Save to wishlist"} aria-pressed={saved}><Heart size={21} fill={saved?"currentColor":"none"}/></button></div>
  </div>
  {zoom!==null&&<dialog className="pd-lightbox" ref={el=>{if(el&&!el.open)el.showModal();}} onCancel={()=>setZoom(null)} onClick={e=>{if(e.target===e.currentTarget)setZoom(null);}}><button aria-label="Close enlarged image" onClick={()=>setZoom(null)}><X size={22}/></button><img src={imageOf(product.variants[zoom])} alt={`${product.name}, ${product.variants[zoom].name}`} style={{filter:product.variants[zoom].filter||"none"}}/></dialog>}
 </section>;
}
