import { useFavorites } from "../lib/favorites.js";
import { usePageState } from "../lib/navigation.js";
import AddToBagControl from "./AddToBagControl.jsx";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Heart, Plus, X, Search, ShoppingBag, Truck, PackageCheck, Share } from "lucide-react";
import { addToBag } from "./Bag.jsx";
const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
export default function ProductDetail({ product, initialVariant = 0, onBack }) {
 const [variant,setVariant]=usePageState(`product-${product.id}-variant`,initialVariant), [size,setSize]=usePageState(`product-${product.id}-size`,""), [message,setMessage]=useState(""), [zoom,setZoom]=useState(false);
 const [favorites,toggleFavorite]=useFavorites();
 const saved=favorites.includes(product.id);
 const gallery=useRef(null);
 const current=product.variants[variant];
 const chooseColor=i=>{setVariant(i);setMessage("");gallery.current?.scrollTo({left:i*gallery.current.clientWidth*.84,behavior:"smooth"});};
 useEffect(()=>{document.body.classList.add("product-detail-active");
 gallery.current?.scrollTo({left:variant*gallery.current.clientWidth*.84,behavior:"instant"});
 window.dispatchEvent(new Event("sava-product-dock"));
 return()=>{document.body.classList.remove("product-detail-active");queueMicrotask(()=>window.dispatchEvent(new Event("sava-product-dock")));};},[]);
 const favorite=()=>toggleFavorite(product.id);
 const share=async()=>{try { const data={title:product.name,text:`${product.name} — ₵${product.price}`,url:location.href}; if(navigator.share)await navigator.share(data); else {await navigator.clipboard.writeText(`${data.text} ${data.url}`);setMessage("Link copied.");} }catch(error){if(error.name!=="AbortError")setMessage("Sharing is unavailable in this browser.");}};
 const buy=()=>{if(!size){setMessage("Choose a size first.");return;}setMessage("Checkout is not connected yet.");};
 const add=()=>{if(!size){setMessage("Choose a size first.");return;}addToBag([{name:`${product.name} — ${current.name}`,price:product.price,size,image:current.image}],false);setMessage("");return true;};
 return <section className="product-detail" aria-label={product.name}>
  <div className="pd-topbar"><button onClick={onBack} aria-label="Back to products"><ArrowLeft size={21}/></button><form className="pd-search" onSubmit={e=>{e.preventDefault();onBack();}}><Search size={17}/><input aria-label="Search clothing" placeholder="Search clothing"/></form><a href="#cart" aria-label="Shopping bag"><ShoppingBag size={21}/></a></div>
  <div className="pd-layout"><div className="pd-gallery"><div className="pd-gallery-track" ref={gallery} onScroll={e=>{const i=Math.round(e.currentTarget.scrollLeft/(e.currentTarget.clientWidth*.84));if(i<product.variants.length)setVariant(i);}}>{product.variants.map(v=><button key={v.name} className="pd-main-image" onClick={()=>setZoom(true)} aria-label={`Enlarge ${v.name} product image`}><img src={v.image} alt={`${product.name} in ${v.name}`}/></button>)}</div><div className="pd-gallery-swatches">{product.variants.map((v,i)=><button key={v.name} aria-label={`View ${v.name}`} aria-pressed={i===variant} style={{background:v.color}} onClick={()=>chooseColor(i)}/>)}</div><div className="pd-gallery-dots" aria-label="Product images">{product.variants.map((v,i)=><button key={v.name} aria-label={`Show ${v.name}`} aria-pressed={i===variant} onClick={()=>chooseColor(i)}/>)}</div></div>
  <div className="pd-info"><div className="pd-heading"><h1>{product.name} - {current.name}</h1><button onClick={favorite} aria-label={saved?"Remove from wishlist":"Save to wishlist"} aria-pressed={saved}><Heart size={22} fill={saved?"currentColor":"none"}/></button></div>
   <div className="pd-price-row"><p>₵{product.price} <del>₵{product.originalPrice}</del></p><span>−{product.discount}%</span></div>
   <fieldset className="pd-options"><legend>Size <span>{size||"Select a size"}</span></legend><div className="pd-sizes">{(product.sizes||sizes).map(value=><button key={value} aria-pressed={size===value} onClick={()=>{setSize(value);setMessage("");}}>{value}</button>)}</div></fieldset>
   <fieldset className="pd-options"><legend>Color <span>{current.name}</span></legend><div className="pd-swatches">{product.variants.map((v,i)=><button key={v.name} title={v.name} aria-label={v.name} aria-pressed={i===variant} style={{"--color":v.color}} onClick={()=>{chooseColor(i);}}/>)}</div></fieldset>
   <div className="pd-delivery"><p><Truck size={18}/><span>Delivery options available at checkout</span></p><p><PackageCheck size={18}/><span>Delivery & returns information</span></p></div>
   <div className="pd-accordions"><details><summary>Product details</summary><p>{product.description||`${product.name} in ${current.name.toLowerCase()}. A versatile piece for your everyday rotation.`}</p></details><details><summary>Why you’ll love this</summary><p>An easy addition to your everyday wardrobe.</p></details></div>
   <div className="pd-purchase"><div className="pd-feedback" role="status">{message}</div><div className="pd-purchase-row"><button className="pd-share" onClick={share} aria-label="Share product"><Share size={19}/></button><button className="pd-buy" onClick={buy}>Buy now</button><div className="pd-menu-space" id="product-menu-slot"/><AddToBagControl item={{name:`${product.name} — ${current.name}`,size}} onAdd={add}/><button className="pd-save" onClick={favorite} aria-label={saved?"Remove from wishlist":"Save to wishlist"} aria-pressed={saved}><Heart size={21} fill={saved?"currentColor":"none"}/></button></div></div>
  </div></div>
  {zoom&&<dialog className="pd-lightbox" ref={el=>{if(el&&!el.open)el.showModal();}} onCancel={()=>setZoom(false)} onClick={e=>{if(e.target===e.currentTarget)setZoom(false);}}><button aria-label="Close enlarged image" onClick={()=>setZoom(false)}><X size={22}/></button><img src={current.image} alt={`${product.name}, ${current.name}`}/></dialog>}
 </section>;
}
