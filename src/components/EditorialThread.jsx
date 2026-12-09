import {threadProfile,loadThreadProfile} from "../lib/thread-profile.js";
import {anchorThreadStart} from "../lib/thread-anchors.js";
import {transitSpin,CHECKPOINT_SETTLE_MS} from "../lib/thread-checkpoints.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
export default function EditorialThread(){
 const [profile,setProfile]=useState(()=>threadProfile());
 const activeProfile=useRef(profile);
 const [rigPoints,setRigPoints]=useState(()=>loadThreadProfile(profile).normalizedPoints);
 const [checkpointTargets,setCheckpointTargets]=useState(()=>loadThreadProfile(profile).checkpointTargets);
 useLayoutEffect(()=>{const update=()=>{const next=threadProfile();if(next===activeProfile.current)return;activeProfile.current=next;const data=loadThreadProfile(next);setProfile(next);setRigPoints(data.normalizedPoints);setCheckpointTargets(data.checkpointTargets);};window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[]);
 const motionRef=useRef(null), viewportRef=useRef(null);
 const pathRef=useRef(null),discountRef=useRef(null);
 const ref=useRef(null), [geometry,setGeometry]=useState(null);
 const modelRef=useRef(null),[modelReady,setModelReady]=useState(false);
 const stopsRef=useRef({second:{started:null,done:false}});
 useEffect(()=>{
  let disposed=false,loading=false;
  const main=ref.current.parentElement;
  const observer=new IntersectionObserver(async entries=>{
   if(!entries.some(entry=>entry.isIntersecting)||loading)return;loading=true;observer.disconnect();
   try{
    const [{createCropRenderer},{SpinController}]=await Promise.all([import('../lib/garments/CropRenderer.js'),import('../lib/garments/spin.js')]);
    const viewer=await createCropRenderer('crop');
    if(disposed){viewer.dispose();return;}
    viewer.canvas.className='shirt-thread-model';viewer.canvas.setAttribute('aria-label','Turquoise crop top. Drag to turn.');viewer.canvas.setAttribute('role','img');
    const spin=new SpinController(viewer.canvas,{sensitivity:.012,friction:2.2,smoothing:14,maxSpeed:14});spin.target=spin.angle=-.35;
    modelRef.current={viewer,spin};setModelReady(true);
   }catch(error){console.warn('Path crop top could not load.',error);}
  },{rootMargin:'180px'});
  main.querySelectorAll('.brand-statement,#seasonal').forEach(section=>observer.observe(section));
  return()=>{disposed=true;observer.disconnect();if(modelRef.current){modelRef.current.spin.dispose();modelRef.current.viewer.canvas.remove();modelRef.current.viewer.dispose();modelRef.current=null;}};
 },[]);
 useLayoutEffect(()=>{
  const main=ref.current.parentElement;
  let frame;
  const measure=()=>{
   const shirt=main.querySelector(".statement-shirt-anchor"), categories=main.querySelector("#categories");
   if(!shirt||!categories)return;
   const root=main.getBoundingClientRect(), start=shirt.getBoundingClientRect(), end=categories.getBoundingClientRect();
   const w=root.width, top=start.bottom-root.top-5, h=end.bottom-root.top-top+42;
   if(w<=0||h<=0)return;
   const x=start.left-root.left+start.width*.5, edge=Math.max(12,w*.025), right=w-edge;
   const original=[[x,0],[x,h*.07],[edge,h*.04],[edge,h*.16],[edge,h*.29],[right,h*.26],[right,h*.42],[right,h*.58],[edge,h*.55],[edge,h*.74],[edge,h*.9],[right,h*.86],[right,h]];
   const savedPoints=rigPoints?rigPoints.map(([x,y])=>[x*w,y*h]):original;
   // Range measures the text itself, rather than the paragraph/heading's full
   // block width. This also follows font loading and mobile line wrapping.
   const textAnchor=(selector,halfWidth)=>{
    const element=main.querySelector(selector);if(!element)return null;
    const range=document.createRange();range.selectNodeContents(element.firstChild);
    const box=range.getClientRects()[0]||element.getBoundingClientRect();
    return {x:Math.min(w-halfWidth-12,box.right-root.left+halfWidth+14),y:box.top+box.height/2-root.top-top};
   };
   const modelScale=w<=809?1.95:1.3;
   const bagWidth=start.width*modelScale*1.32,bagHeight=bagWidth*175/192;
   const caption=main.querySelector('.statement-caption');
   const captionRange=document.createRange();
   if(caption)captionRange.selectNodeContents(caption.firstChild);
   const captionBox=caption?captionRange.getClientRects()[0]:null;
   const discount=captionBox?{x:captionBox.right-root.left+10,y:captionBox.top-root.top-top+captionBox.height/2}:null;
   const first=textAnchor('.statement-caption',start.width/2),second=textAnchor('#seasonal-title',start.width*modelScale/2);
   const points=first&&second?anchorThreadStart(savedPoints,first,second):savedPoints;
   // Only the first two anchored bends are active. Sampling the dormant tail
   // can choose a later crossing at the same Y after section heights change.
   const motionPoints=first&&second?points.slice(0,7):points;
   const d='M '+motionPoints[0].join(' ')+motionPoints.slice(1).map((p,i)=>(i%3===0?' C ':' ')+p.join(' ')).join('');
   const segments=Array.from({length:(points.length-1)/3},(_,i)=>points.slice(i*3,i*3+4));
   const pointAt=(points,t)=>{
    const u=1-t;
    return {x:u*u*u*points[0][0]+3*u*u*t*points[1][0]+3*u*t*t*points[2][0]+t*t*t*points[3][0],y:u*u*u*points[0][1]+3*u*u*t*points[1][1]+3*u*t*t*points[2][1]+t*t*t*points[3][1]};
   };
   const checkpoints=["#seasonal","#accessories","#categories",".statement-caption"].map((selector,index)=>{
    if(index===0&&second)return second;
    if(index===3&&first)return first;
    const section=main.querySelector(selector);
    const aboveSection=section.getBoundingClientRect().top-root.top-top-18;
    const previous=index===0?h*.16:h*.74;
    const target=Math.max(12,Math.min(h-12,checkpointTargets?.[index]!=null?checkpointTargets[index]*h:(index===0||index===2)?(aboveSection+previous)/2:aboveSection));
    const segment=segments.find(points=>points[3][1]>=target)||segments.at(-1);
    let low=0,high=1;
    for(let i=0;i<24;i++){const mid=(low+high)/2;if(pointAt(segment,mid).y<target)low=mid;else high=mid;}
    return pointAt(segment,(low+high)/2);
   });
   const title=main.querySelector('#seasonal-title');
   const titleRange=document.createRange();
   if(title)titleRange.selectNodeContents(title.firstChild);
   const titleBox=title?titleRange.getClientRects()[0]:null;
   const titleBottom=titleBox?titleBox.bottom-root.top-top:checkpoints[0].y;
   const bag={width:bagWidth,height:bagHeight,offset:titleBottom-checkpoints[0].y-bagHeight};
   setGeometry(old=>old&&old.discount?.x===discount?.x&&old.discount?.y===discount?.y&&old.d===d&&Math.abs(old.w-w)<.5&&Math.abs(old.h-h)<.5&&Math.abs(old.top-top)<.5&&old.checkpoints.every((point,i)=>Math.abs(point.x-checkpoints[i].x)<.5&&Math.abs(point.y-checkpoints[i].y)<.5)?old:{w,h,top,d,checkpoints,points,bag,discount});
  };
  const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(update);observer.observe(main);
  main.querySelectorAll('.brand-statement,#seasonal,#accessories,#categories').forEach(node=>observer.observe(node));
  window.addEventListener('resize',update);document.fonts.ready.then(update);update();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',update);};
 },[rigPoints,checkpointTargets]);
 useLayoutEffect(()=>{
  if(!geometry||!pathRef.current)return;
  const main=ref.current.parentElement, shirt=main.querySelector(".statement-fixed-shirt"), anchor=main.querySelector(".statement-shirt-anchor");
  if(!shirt||!anchor)return;
  const path=pathRef.current, length=path.getTotalLength();
  // Cache curve samples once per layout, keeping scroll work to a transform.
  const samples=Array.from({length:301},(_,i)=>path.getPointAtLength(length*i/300));
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const model=modelRef.current;
  if(model)anchor.appendChild(model.viewer.canvas);
  const checkpoint=geometry.checkpoints[0].y;
  const firstCheckpoint=geometry.checkpoints[3].y;
  const stops=stopsRef.current;
  let frame=0, cursor=motionRef.current?motionRef.current.cursor*geometry.h/motionRef.current.height:null, previousTime=0, previousX=null, bend=0, pack=0;
  // Safari's toolbar must not change the story's trigger or packing distance.
  if(!viewportRef.current||viewportRef.current.width!==innerWidth)viewportRef.current={width:innerWidth,height:innerHeight};
  const viewportHeight=viewportRef.current.height;
  const modelScale=geometry.w<=809?1.95:1.3;
  const sizeModel=box=>{
   const width=box.width*modelScale,height=box.height*modelScale;
   model.viewer.canvas.style.width=`${width}px`;model.viewer.canvas.style.height=`${height}px`;
   model.viewer.canvas.style.left=`${(box.width-width)/2}px`;model.viewer.canvas.style.top=`${(box.height-height)/2}px`;
   const ratio=Math.min(devicePixelRatio||1,1.75);
   return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))];
  };
  const draw=(time=performance.now())=>{
   frame=0;if(document.hidden)return;
   if(media.matches){
    shirt.style.transform="";shirt.style.visibility="hidden";
    if(model){
     const box=anchor.getBoundingClientRect(),[width,height]=sizeModel(box);
     model.viewer.canvas.style.transform='rotate(7deg)';model.viewer.canvas.style.opacity='1';model.viewer.canvas.style.pointerEvents='auto';
     model.viewer.render(width,height,time,0,0,model.spin.target);
    }
    return;
   }
   const root=main.getBoundingClientRect(), box=anchor.getBoundingClientRect();
   const raw=viewportHeight*.55-root.top-geometry.top;
   const requested=raw;
   let target=Math.max(0,Math.min(checkpoint,requested));
   if(requested<checkpoint-32){stops.second.started=null;stops.second.done=false;}

   const elapsed=previousTime?Math.min(64,time-previousTime):16.67;
   previousTime=time;
   if(cursor===null)cursor=target;
   cursor+=(target-cursor)*(1-Math.exp(-elapsed/180));
   let holding=false;
   if(!stops.second.done&&requested>=checkpoint&&Math.abs(cursor-checkpoint)<.75){
    cursor=checkpoint;holding=true;
    if(stops.second.started===null)stops.second.started=time;
    if(time-stops.second.started>=CHECKPOINT_SETTLE_MS){stops.second.done=true;holding=false;}
   }
   // Complete entry during the final approach, while the bag is still in view.
   pack=Math.max(0,Math.min(1,(cursor-checkpoint+100)/100));
   // The bag stays parked; only the crop moves below its opening.
   const travel=Math.min(cursor,checkpoint);
   if(discountRef.current)discountRef.current.dataset.active=String(cursor>=firstCheckpoint-20);
   const moving=Math.abs(target-cursor)>.1;
   if(!moving)cursor=target;
   let low=0,high=samples.length-1;
   while(high-low>1){const mid=(low+high)>>1;if(samples[mid].y<travel)low=mid;else high=mid;}
   const a=samples[low],b=samples[high],t=(travel-a.y)/(b.y-a.y||1);
   const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t;
   const velocity=previousX===null?0:(x-previousX)*16.67/Math.max(1,elapsed);
   previousX=x;
   const desired=Math.max(-12,Math.min(12,-velocity*1.6));
   bend+=(desired-bend)*(1-Math.exp(-elapsed/110));
   const originX=box.left-root.left+box.width/2;
   const enter=Math.min(1,travel/60);
   const centerOffset=geometry.top-(box.top-root.top+box.height/2);
   shirt.style.transform=`translate3d(${x-originX}px,${y+centerOffset*enter}px,0) rotate(${7+bend*.9}deg)`;
   motionRef.current={cursor,height:geometry.h};
   let modelMoving=false;
   if(model){
    const eased=pack*pack*(3-2*pack);
    const [width,height]=sizeModel(box);
    const approachDistance=Math.min(240,Math.max(180,box.height*modelScale));
    const approach=Math.max(0,Math.min(1,(travel-checkpoint+approachDistance)/approachDistance));
    const approachEase=approach*approach*(3-2*approach);
    const arrivalScale=1-.28*approachEase;
    // Dock the garment above the actual bag mouth, then lower it into the body.
    // Both targets follow the parked bag when its title alignment changes.
    const mouthY=checkpoint+geometry.bag.offset+geometry.bag.height*.38;
    const dockY=mouthY-box.height*modelScale*.72*.38;
    const insideY=checkpoint+geometry.bag.offset+geometry.bag.height*.64;
    const drop=(dockY-checkpoint)*approachEase+(insideY-dockY)*eased;
    model.viewer.canvas.style.transform=`translate3d(${x-originX}px,${y+centerOffset*enter+drop}px,0) rotate(${7+bend*.9}deg) scale(${arrivalScale*(1-eased*.25)})`;
    model.viewer.canvas.style.opacity=String(1-Math.max(0,(eased-.85)/.15));model.viewer.canvas.style.pointerEvents=eased<.95?'auto':'none';
    if(eased<1){
     model.spin.update(Math.min(1/30,elapsed/1000));
     modelMoving=model.viewer.render(width,height,time,x,y,model.spin.angle+transitSpin(travel,firstCheckpoint,checkpoint));
     modelMoving||=model.spin.dragging||Math.abs(model.spin.velocity)>.001||Math.abs(model.spin.target-model.spin.angle)>.001;
    }
   }
   if(moving||holding||Math.abs(bend)>.05||modelMoving)frame=requestAnimationFrame(draw);
  };
  const update=()=>{if(!frame){previousTime=0;frame=requestAnimationFrame(draw);}};
  const spinMove=()=>{if(model?.spin.dragging)update();};
  model?.viewer.canvas.addEventListener('pointerdown',update);window.addEventListener('pointermove',spinMove);window.addEventListener('pointerup',spinMove);document.addEventListener('visibilitychange',update);
  window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);media.addEventListener("change",update);draw();
  return()=>{cancelAnimationFrame(frame);model?.viewer.canvas.removeEventListener('pointerdown',update);window.removeEventListener('pointermove',spinMove);window.removeEventListener('pointerup',spinMove);document.removeEventListener('visibilitychange',update);model?.viewer.canvas.remove();window.removeEventListener("scroll",update);window.removeEventListener("resize",update);media.removeEventListener("change",update);shirt.style.transform="";shirt.style.visibility="";};
 },[geometry,modelReady]);
 return <div ref={ref} className="editorial-thread">{geometry&&<svg style={{top:geometry.top,height:geometry.h}} viewBox={`0 0 ${geometry.w} ${geometry.h}`} width="100%" fill="none"><path ref={pathRef} d={geometry.d} stroke="none" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>{geometry.checkpoints.map((point,index)=>(index===0||index===3)&&<circle key={index} cx={point.x} cy={point.y} r="5" fill="none"/>)}</svg> }{geometry&&<span ref={discountRef} className="thread-discount-tag" data-active="false" style={{top:geometry.top+(geometry.discount?.y??geometry.checkpoints[3].y)-16,left:geometry.discount?.x??geometry.checkpoints[3].x}}>50% off</span>}{geometry&&<div className="thread-checkpoint-bag" style={{top:geometry.top+geometry.checkpoints[0].y+geometry.bag.offset,left:geometry.checkpoints[0].x-geometry.bag.width/2,width:geometry.bag.width,height:geometry.bag.height}}><img className="thread-bag-back" src="/assets/final/sava-paper-bag-shirts.webp" alt="Sava shopping bag"/><img className="thread-bag-front" src="/assets/final/sava-paper-bag-shirts.webp" alt="" aria-hidden="true"/></div>}</div>;
}
