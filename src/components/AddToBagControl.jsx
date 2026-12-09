import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LazyMotion, domAnimation, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";
import { readBag, writeBag, useBag } from "./Bag.jsx";
// Interaction inspired by https://animorio.com/en/animations/add-to-cart-button/
export default function AddToBagControl({ item, onAdd }) {
 const items=useBag(), reduce=useReducedMotion(), [pulse,setPulse]=useState(0);
 const keyboard=useRef(false);
 const pendingFocus=useRef(null);
 const cancelFocus=useCallback(()=>{
  pendingFocus.current?.cleanup();
  pendingFocus.current=null;
 },[]);
 useEffect(()=>cancelFocus,[cancelFocus]);
 const queueFocus=(target,origin)=>{
  cancelFocus();
  if(!keyboard.current||document.activeElement!==origin)return;
  // Presence waits for the outgoing animation. Follow the user's keyboard
  // action when the next control mounts, unless they have already moved on.
  const leave=event=>{
   if(event.type!=="keydown"||event.key==="Tab")cancelFocus();
  };
  const changed=event=>{if(event.target!==origin)cancelFocus();};
  const cleanup=()=>{
   document.removeEventListener("keydown",leave,true);
   document.removeEventListener("pointerdown",leave,true);
   document.removeEventListener("focusin",changed,true);
   window.removeEventListener("blur",cancelFocus);
  };
  pendingFocus.current={target,origin,cleanup};
  document.addEventListener("keydown",leave,true);
  document.addEventListener("pointerdown",leave,true);
  document.addEventListener("focusin",changed,true);
  window.addEventListener("blur",cancelFocus);
 };
 const mounted=useCallback((target,node)=>{
  const pending=pendingFocus.current;
  if(!node||pending?.target!==target)return;
  const active=document.activeElement;
  const follow=active===pending.origin||(!pending.origin.isConnected&&active===document.body);
  cancelFocus();
  if(follow)node.focus({preventScroll:true});
 },[cancelFocus]);
 const bindAdd=useCallback(node=>mounted("add",node),[mounted]);
 const bindPlus=useCallback(node=>mounted("plus",node),[mounted]);
 const id=`${item.name}|${item.size}`.toLowerCase();
 const count=items.find(row=>row.id===id)?.qty||0;
 const bump=event=>{if(count>=9)return;if(count===0)queueFocus("plus",event.currentTarget);if(onAdd())setPulse(n=>n+1);else cancelFocus();};
 const decrement=event=>{if(count===1)queueFocus("add",event.currentTarget);const current=readBag();writeBag(current.flatMap(row=>row.id!==id?[row]:row.qty>1?[{...row,qty:row.qty-1}]:[]));};
 const spring=reduce?{duration:0}:{duration:.16,ease:[.2,.8,.2,1]};
 return <LazyMotion features={domAnimation} strict><div className="animated-bag" onKeyDown={()=>{keyboard.current=true;}} onPointerDown={()=>{keyboard.current=false;}}>
  <m.div className="animated-bag-pill" animate={{scaleY:pulse&&!reduce?[1,.93,1.04,1]:1}} transition={{duration:reduce?0:.12}} key={id}>
  <AnimatePresence mode="wait" initial={false}>{count===0?<m.button ref={bindAdd} key="add" className="animated-bag-add" aria-label="Add to bag" onClick={bump} exit={reduce?{opacity:0}:{opacity:0,y:-22,rotate:-6}} transition={{duration:reduce?0:.07}}><m.span animate={reduce?{}:{y:[0,-3,0]}}><ShoppingBag size={15}/></m.span><span>Add to bag</span></m.button>:<m.div key="quantity" className="animated-bag-stepper" role="group" aria-label="Quantity in bag" initial={reduce?false:{opacity:0,scale:.75}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:reduce?1:.8}} transition={spring}>
   <button onClick={decrement} aria-label={count===1?"Remove from bag":"Remove one"}>{count===1?<Trash2 size={14}/>:<Minus size={14}/>}</button><div className="animated-bag-count"><AnimatePresence mode="popLayout" initial={false}><m.span key={count} initial={reduce?false:{y:15,opacity:0}} animate={{y:0,opacity:1}} exit={{y:-15,opacity:0}} transition={{duration:reduce?0:.12}}>{count}</m.span></AnimatePresence></div><button ref={bindPlus} onClick={bump} disabled={count>=9} aria-label="Add one more"><Plus size={14}/></button>
  </m.div>}</AnimatePresence></m.div>
  <AnimatePresence>{pulse>0&&!reduce&&<m.span key={pulse} className="animated-bag-pop" aria-hidden="true" initial={{opacity:1,y:0}} animate={{opacity:0,y:-32}} exit={{opacity:0}} transition={{duration:.4}}>+1</m.span>}</AnimatePresence>
  <span className="bag-sr" role="status">{count?`${count} in your bag`: ""}</span>
 </div></LazyMotion>;
}
