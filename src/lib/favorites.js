import { useEffect, useState } from "react";
const KEY="sava-favorites", EVENT="sava-favorites-change";
function read(){try{const ids=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(ids)?ids.filter(id=>typeof id==="string"):[];}catch{return [];}}
export function useFavorites(){
 const [ids,setIds]=useState(read);
 useEffect(()=>{const sync=()=>setIds(read());window.addEventListener(EVENT,sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener(EVENT,sync);window.removeEventListener("storage",sync);};},[]);
 const toggle=id=>{const current=read(), next=current.includes(id)?current.filter(value=>value!==id):[...current,id];try{localStorage.setItem(KEY,JSON.stringify(next));}catch{}setIds(next);window.dispatchEvent(new Event(EVENT));};
 return [ids,toggle];
}
