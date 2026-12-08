import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";
import { readBag, writeBag, useBag } from "./Bag.jsx";
// Interaction inspired by https://animorio.com/en/animations/add-to-cart-button/
export default function AddToBagControl({ item, onAdd }) {
 const items=useBag(), reduce=useReducedMotion(), [pulse,setPulse]=useState(0);
 const addButton=useRef(null), plusButton=useRef(null), keyboard=useRef(false);
 const id=`${item.name}|${item.size}`.toLowerCase();
 const count=items.find(row=>row.id===id)?.qty||0;
 const bump=()=>{if(count>=9)return;if(onAdd()){setPulse(n=>n+1);if(keyboard.current)requestAnimationFrame(()=>plusButton.current?.focus());}};
 const decrement=()=>{const current=readBag();writeBag(current.flatMap(row=>row.id!==id?[row]:row.qty>1?[{...row,qty:row.qty-1}]:[]));if(count===1&&keyboard.current)requestAnimationFrame(()=>addButton.current?.focus());};
 const spring=reduce?{duration:0}:{duration:.16,ease:[.2,.8,.2,1]};
 return <div className="animated-bag" onKeyDown={()=>{keyboard.current=true;}} onPointerDown={()=>{keyboard.current=false;}}>
  <motion.div className="animated-bag-pill" animate={{scaleY:pulse&&!reduce?[1,.93,1.04,1]:1}} transition={{duration:reduce?0:.12}} key={id}>
  <AnimatePresence mode="wait" initial={false}>{count===0?<motion.button ref={addButton} key="add" className="animated-bag-add" onClick={bump} exit={reduce?{opacity:0}:{opacity:0,y:-22,rotate:-6}} transition={{duration:reduce?0:.07}}><motion.span animate={reduce?{}:{y:[0,-3,0]}}><ShoppingBag size={15}/></motion.span><span>Add to bag</span></motion.button>:<motion.div key="quantity" className="animated-bag-stepper" role="group" aria-label="Quantity in bag" initial={reduce?false:{opacity:0,scale:.75}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:reduce?1:.8}} transition={spring}>
   <button onClick={decrement} aria-label={count===1?"Remove from bag":"Remove one"}>{count===1?<Trash2 size={14}/>:<Minus size={14}/>}</button><div className="animated-bag-count"><AnimatePresence mode="popLayout" initial={false}><motion.span key={count} initial={reduce?false:{y:15,opacity:0}} animate={{y:0,opacity:1}} exit={{y:-15,opacity:0}} transition={{duration:reduce?0:.12}}>{count}</motion.span></AnimatePresence></div><button ref={plusButton} onClick={bump} disabled={count>=9} aria-label="Add one more"><Plus size={14}/></button>
  </motion.div>}</AnimatePresence></motion.div>
  <AnimatePresence>{pulse>0&&!reduce&&<motion.span key={pulse} className="animated-bag-pop" aria-hidden="true" initial={{opacity:1,y:0}} animate={{opacity:0,y:-32}} exit={{opacity:0}} transition={{duration:.4}}>+1</motion.span>}</AnimatePresence>
  <span className="bag-sr" role="status">{count?`${count} in your bag`: ""}</span>
 </div>;
}
