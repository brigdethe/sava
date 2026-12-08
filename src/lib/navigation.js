import { useEffect, useRef, useState } from "react";
const EVENT="sava-navigation";
export function usePageState(key, initial) {
 const fallback=useRef(initial);
 const read=()=>history.state?.sava?.[key] ?? (typeof fallback.current==="function"?fallback.current():fallback.current);
 const [value,setValue]=useState(read);
 useEffect(()=>{const sync=()=>setValue(read());window.addEventListener(EVENT,sync);window.addEventListener("popstate",sync);window.addEventListener("hashchange",sync);return()=>{window.removeEventListener(EVENT,sync);window.removeEventListener("popstate",sync);window.removeEventListener("hashchange",sync);};},[key]);
 const update=next=>{const old=read(), resolved=typeof next==="function"?next(old):next;history.replaceState({...history.state,sava:{...history.state?.sava,[key]:resolved}},"",location.href);setValue(resolved);};
 return [value,update];
}
export function navigateShop(patch) {
 const sava={...history.state?.sava,...patch};
 const department=sava.audience||"Women";
 const params=new URLSearchParams();
 if(sava.collection)params.set("collection",sava.collection);
 if(sava.query)params.set("q",sava.query);
 if(sava.selected){params.set("product",sava.selected.product.id);params.set("variant",sava.selected.variant);}
 const hash=`#shop/${encodeURIComponent(department)}${params.size?"?"+params:""}`;
 if(hash===location.hash)return;
 history.replaceState({...history.state,savaScroll:scrollY},"",location.href);
 history.pushState({sava,savaScroll:0,savaParent:true},"",hash);
 window.dispatchEvent(new Event(EVENT));
}
export function shopBack(patch){if(history.state?.savaParent)history.back();else navigateShop(patch);}
export function installNavigation(onRoute) {
 const previous=history.scrollRestoration;history.scrollRestoration="manual";
 let frame;
 const save=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>history.replaceState({...history.state,savaScroll:scrollY},"",location.href));};
 const change=()=>{cancelAnimationFrame(frame);const y=history.state?.savaScroll||0;onRoute(location.hash);requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,y)));};
 history.replaceState({...history.state,savaScroll:scrollY},"",location.href);
 window.addEventListener("scroll",save,{passive:true});
 for(const event of [EVENT,"popstate","hashchange"])window.addEventListener(event,change);
 return()=>{cancelAnimationFrame(frame);history.scrollRestoration=previous;window.removeEventListener("scroll",save);for(const event of [EVENT,"popstate","hashchange"])window.removeEventListener(event,change);};
}
