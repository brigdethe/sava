import {useEffect,useLayoutEffect,useRef,useState} from 'react';

export default function SeasonalCrop({variant='crop',autoSpin=0,color,travelX=0,scrollRotation=0}){
 const garment=variant==='polo'?'polo shirt':'crop top';
 const host=useRef(null),[status,setStatus]=useState('loading');
 const motion=useRef({travelX,scrollRotation});
 const wakeViewer=useRef(null);
 const viewerRef=useRef(null),colorRef=useRef(color);

 useLayoutEffect(()=>{
  colorRef.current=color;
  viewerRef.current?.setColor(color);
  wakeViewer.current?.();
 },[color]);

 useLayoutEffect(()=>{
  motion.current={travelX,scrollRotation};
  wakeViewer.current?.();
 },[travelX,scrollRotation]);

 useEffect(()=>{
  const element=host.current;
  let viewer=null,spin=null,frame=0,last=0,visible=false,loading=false,disposed=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const render=(time)=>{
   frame=0;if(!viewer||!visible||document.hidden)return;
   const dt=last?Math.min(1/30,(time-last)/1000):1/60;last=time;
   const turning=autoSpin!==0&&!reduced.matches&&!spin.dragging;
   if(turning)spin.target+=autoSpin*dt;
   spin.update(dt);
   const ratio=Math.min(devicePixelRatio||1,1.75),width=Math.max(1,Math.round(element.clientWidth*ratio)),height=Math.max(1,Math.round(element.clientHeight*ratio));
   const {travelX,scrollRotation}=motion.current;
   const moving=viewer.render(width,height,time,travelX,0,spin.angle+scrollRotation);
   if((turning||moving||spin.dragging||Math.abs(spin.velocity)>.001||Math.abs(spin.target-spin.angle)>.001)&&!reduced.matches)frame=requestAnimationFrame(render);
  };
  const wake=()=>{if(!frame&&!disposed&&visible){last=0;frame=requestAnimationFrame(render);}};
  wakeViewer.current=wake;
  const move=()=>{if(spin?.dragging)wake();};
  const keyboard=e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();if(spin){spin.target+=(e.key==='ArrowRight'?1:-1)*.25;wake();}};
  const load=async()=>{
   if(loading)return;loading=true;
   try{
    const [{createCropRenderer},{SpinController}]=await Promise.all([import('../lib/garments/CropRenderer.js'),import('../lib/garments/spin.js')]);
    const instance=await createCropRenderer(variant,{color:colorRef.current});if(disposed){instance.dispose();return;}
    viewer=instance;viewerRef.current=instance;viewer.setColor(colorRef.current);element.appendChild(viewer.canvas);viewer.canvas.className='seasonal-crop-canvas';viewer.canvas.setAttribute('aria-hidden','true');
    spin=new SpinController(viewer.canvas,{sensitivity:.0085,friction:2.2,smoothing:14,maxSpeed:14});spin.target=spin.angle=-.35;
    viewer.canvas.addEventListener('pointerdown',wake);window.addEventListener('pointermove',move);window.addEventListener('pointerup',wake);element.addEventListener('keydown',keyboard);
    setStatus('ready');wake();
   }catch(error){if(!disposed){setStatus('error');console.warn('Seasonal crop viewer could not load.',error);}}
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){load();wake();}else{cancelAnimationFrame(frame);frame=0;}},{rootMargin:'180px'});observer.observe(element);
  const resize=new ResizeObserver(wake);resize.observe(element);
  document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',wake);
  return()=>{
   disposed=true;viewerRef.current=null;wakeViewer.current=null;observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',wake);reduced.removeEventListener('change',wake);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',wake);element.removeEventListener('keydown',keyboard);
   spin?.dispose();
   if(viewer){viewer.canvas.removeEventListener('pointerdown',wake);viewer.canvas.remove();viewer.dispose();}
  };
 },[variant,autoSpin]);
 return <div className="seasonal-crop" aria-label={`Interactive ${garment}`}><div ref={host} className="seasonal-crop-stage" tabIndex={0} role="img" aria-label={`3D ${garment}. Drag or use left and right arrow keys to turn.`} data-state={status}/></div>;
}
