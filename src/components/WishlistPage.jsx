import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useFavorites } from "../lib/favorites.js";
import { navigateShop } from "../lib/navigation.js";
import { holidayProducts } from "../data/holiday.js";
import { catalogProducts } from "../data/catalog.js";
import { ListingCard } from "./ProductListing.jsx";
export default function WishlistPage(){
 const [ids]=useFavorites();
 const products=[...catalogProducts,...holidayProducts].filter(product=>ids.includes(product.id));
 useEffect(()=>{document.body.classList.add("wishlist-active");return()=>document.body.classList.remove("wishlist-active");},[]);
 const open=(product,variant)=>navigateShop({audience:product.departments?.[0]||"Women",collection:"All clothing",query:"",selected:{product,variant},category:"",color:"",minPrice:0,maxPrice:""});
 return <main className="wishlist-page"><header className="cart-heading"><a href="#shop" aria-label="Back to shop"><ArrowLeft size={21}/></a><h1>Your wishlist</h1><span>{products.length} {products.length===1?"piece":"pieces"}</span></header>{products.length?<><p className="wishlist-intro">The pieces you’re keeping an eye on.</p><div className="listing-grid wishlist-grid" style={{"--listing-columns":3}}>{products.map(product=><ListingCard key={product.id} product={product} onOpen={open}/>)}</div></>:<div className="cart-empty"><img src="/assets/YiUnZTXr74PD1drE1Th6MZvyUj4.png" alt=""/><h2>Keep your favourites close.</h2><p>Tap a heart to save a piece here.</p><a href="#shop">Explore the collection</a></div>}</main>;
}
