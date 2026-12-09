import { useEffect } from "react";

// Transform-only, reversible entrances; frames stop once the spring settles.
export function useScrollEntrance({ imageRef, hostRef, side="right", baseY=0, baseXVw=0, scale=1, entryTilt, finalTilt=0, previewFinal=false, triggerOffsetY, onMeasure }) {
  useEffect(() => {
    const image=imageRef.current, host=hostRef.current;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const direction=side === "left" ? -1 : 1;
    let frame=0, visible=true, previousTime=0, progress=0, imageTop=0, distance=0, viewportHeight=innerHeight;
    const startAngle=entryTilt ?? direction*12;
    const target=()=>previewFinal ? 1 : Math.max(0,Math.min(1,(scrollY+viewportHeight*.94-imageTop)/(viewportHeight*.85)));
    const paint=()=>{
      const eased=progress*progress*(3-2*progress);
      image.style.setProperty("--scroll-enter-x",`${(direction*(1-eased)*distance).toFixed(2)}px`);
      image.style.setProperty("--scroll-tilt",`${(finalTilt+(startAngle-finalTilt)*(1-eased)).toFixed(3)}deg`);
    };
    const draw=time=>{
      frame=0;
      const dt=previousTime ? Math.min(time-previousTime,64) : 16;
      previousTime=time;
      const end=target();
      progress+=(end-progress)*(1-Math.exp(-dt/120));
      if(Math.abs(end-progress)<.0005)progress=end;
      paint();
      if(visible && Math.abs(end-progress)>.0005)frame=requestAnimationFrame(draw);
    };
    const update=()=>{
      if(reduced.matches || !visible || frame)return;
      previousTime=0; frame=requestAnimationFrame(draw);
    };
    const measure=()=>{
      onMeasure?.(host);
      const parent=image.offsetParent || host;
      const rect=parent.getBoundingClientRect();
      viewportHeight=innerHeight;
      imageTop=triggerOffsetY !== undefined
        ? rect.top+scrollY+triggerOffsetY
        : rect.top+scrollY+image.offsetTop+baseY-image.offsetHeight*(scale-1)/2;
      const left=rect.left+image.offsetLeft+baseXVw*innerWidth/100;
      distance=(side === "left" ? Math.max(0,left+image.offsetWidth*scale) : Math.max(0,innerWidth-left)) + image.offsetWidth*.2+48;
      update();
    };
    const motionChange=()=>{
      cancelAnimationFrame(frame); frame=0;
      if(reduced.matches) {
        image.style.setProperty("--scroll-enter-x","0px");
        image.style.setProperty("--scroll-tilt",`${finalTilt}deg`);
      } else { measure(); progress=target(); paint(); }
    };
    measure(); motionChange();
    const visibility=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible) { measure(); update(); }
      else { cancelAnimationFrame(frame); frame=0; }
    },{rootMargin:"100px"});
    visibility.observe(host);
    const resize=new ResizeObserver(measure); resize.observe(host);
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",measure,{passive:true});
    reduced.addEventListener("change",motionChange);
    return()=>{
      cancelAnimationFrame(frame); visibility.disconnect(); resize.disconnect();
      window.removeEventListener("scroll",update); window.removeEventListener("resize",measure);
      reduced.removeEventListener("change",motionChange);
    };
  },[imageRef,hostRef,side,baseY,baseXVw,scale,entryTilt,finalTilt,previewFinal,triggerOffsetY,onMeasure]);
}
