import {useEffect,useRef,useState} from 'react';

const messages=['Good clothes.','Your own way.','Everyday essentials.','SavaKlodin.'];
const top=Array.from({length:5},()=>messages).flat();
const bottom=Array(10).fill('Make it your own');

function Band({items,reverse=false}){
 return <div className={`statement-marquee-band${reverse?' is-reversed':''}`} aria-hidden="true">
  <div className="statement-marquee-track">{[0,1].map(copy=><div className="statement-marquee-group" key={copy}>
   {items.map((text,index)=><span key={index}>{text}</span>)}
  </div>)}</div>
 </div>;
}

export default function StatementMarquee(){
 const host=useRef(null),[visible,setVisible]=useState(false);
 useEffect(()=>{
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(host.current);return()=>observer.disconnect();
 },[]);
 return <section ref={host} className="statement-marquee" data-running={visible} aria-label="Good clothes. Your own way. Everyday essentials. SavaKlodin. Make it your own.">
  <Band items={top}/><Band items={bottom} reverse/>
 </section>;
}
