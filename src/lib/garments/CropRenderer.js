import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {measureShirt,buildRig} from './rig.js';
import {makeCropTop} from './crop.js';
import {SpringSystem} from './springs.js';
import {compactGeometry} from './compactGeometry.js';
import {packBoneIndices,instanceGeometry,updateRigWorld} from './cropResources.js';
import {createGarmentColorUpdater} from './cropMaterialColor.js';

// Local clone of shirt move/master, 487c85e. No viewer globals or second scroll path.
let modelPromise;
const preparedModels=new Map();
function baked(mesh){mesh.updateWorldMatrix(true,false);const g=mesh.geometry.clone();for(const name of ['position','normal','uv','color']){const a=g.attributes[name];if(!a)continue;const data=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)data[i*a.itemSize+k]=a.getComponent(i,k);g.setAttribute(name,new THREE.BufferAttribute(data,a.itemSize));}g.applyMatrix4(mesh.matrixWorld);return g;}
function source(variant='crop'){
 if(preparedModels.has(variant))return preparedModels.get(variant);
 const promise=(modelPromise??=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/models/shirt-move/polo.glb').catch(error=>{modelPromise=null;throw error;})).then(gltf=>{
 const geoms={};gltf.scene.traverse(o=>{if(o.isMesh)geoms[o.name]={geo:baked(o),mat:o.material};});
 const extras=Object.entries(geoms).filter(([k])=>k!=='body').map(([,v])=>v.geo.attributes.position.array);
 const measure=measureShirt(geoms.body.geo.attributes.position.array,extras);
 const crop=variant==='polo'?{geoms,measure}:makeCropTop(geoms,measure);
 const rig=buildRig(crop.measure,{sleeveBones:5,hemChains:8,hemBones:3});
 for(const {geo} of Object.values(crop.geoms)){compactGeometry(geo);rig.skinGeometry(geo);packBoneIndices(geo);}
 rig.skeleton.dispose();
 if(variant!=='polo')for(const {geo} of Object.values(geoms))geo.dispose();
 return crop;
 }).catch(error=>{preparedModels.delete(variant);throw error;});
 preparedModels.set(variant,promise);return promise;
}
const clamp=(x,m)=>m*Math.tanh(x/m);
// Warm the same cached geometry used by the viewer, without creating a WebGL
// context or starting physics while the opening animation is on screen.
export function preloadCrop(){return source('crop');}
export async function createCropRenderer(variant='crop',{color}={}){
 const crop=await source(variant),measure=crop.measure;
 const canvas=document.createElement('canvas'),renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.92;
 const scene=new THREE.Scene(),pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.42;pmrem.dispose();room.dispose();
 const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(-.8,2.2,1.6);scene.add(key);const rim=new THREE.DirectionalLight(0xffffff,.6);rim.position.set(1.5,.8,-1.8);scene.add(rim);
 const pivot=new THREE.Group();pivot.rotation.order='ZXY';scene.add(pivot);
 const rig=buildRig(measure,{sleeveBones:5,hemChains:8,hemBones:3});pivot.add(rig.root);pivot.updateMatrixWorld(true);
 const resources=[],textures=new Map(),colorParts=[];
 const texture=src=>{if(!src)return null;if(!textures.has(src)){const copy=src.clone();copy.needsUpdate=true;textures.set(src,copy);}return textures.get(src);};
 for(const [name,{geo:prepared,mat:src}] of Object.entries(crop.geoms)){
  const geo=instanceGeometry(prepared);
  const defaultColor=variant==='crop'?(name==='body'?0x21d4ce:0xfff9ee):0xe8e7e3;
  const mat=new THREE.MeshPhysicalMaterial({normalMap:texture(src.normalMap),map:name==='buttons'?texture(src.map):null,color:name==='buttons'?src.color:(color??(variant==='crop'?(name==='body'?0x21d4ce:0xfff9ee):0xe8e7e3)),roughness:Math.max(.75,src.roughness),metalness:0,sheen:name==='buttons'?0:variant==='crop'?.25:.6,sheenColor:0xffffff,sheenRoughness:.75,side:THREE.DoubleSide,vertexColors:!!geo.attributes.color});
  if(mat.normalMap)mat.normalScale.set(.5,.5);
  colorParts.push({name,material:mat,defaultColor});
  mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb *= 0.55;');};
  const mesh=new THREE.SkinnedMesh(geo,mat);mesh.frustumCulled=false;pivot.add(mesh);mesh.bind(rig.skeleton);resources.push(geo,mat);
 }
 const springs=new SpringSystem(rig.chains,pivot,{sleeve:{mode:'lag',lagTime:.07,tipLag:.04,tipBend:.12,stiffness:.5,damping:.045,airDrag:.02,gravity:0,maxAngle:.7,tipStiff:6,tipMaxAngle:.04},hem:{stiffness:6,damping:.1,airDrag:.015,gravity:0,looseTip:.3,maxAngle:.1}});
 springs.colliders.hemEllipse={a:measure.torsoX*.82,bf:measure.torsoZf*.82,bb:-measure.torsoZb*.82};
 const camera=new THREE.PerspectiveCamera(26,1,.05,20);camera.position.set(0,(measure.ymin+measure.ymax)/2,2.35);camera.lookAt(0,camera.position.y,0);
 const bands={belly:{x:0,v:0,last:0,vel:0},waist:{x:0,v:0,last:0,vel:0},collar:{x:0,v:0,last:0,vel:0}};
 let yaw=-.35,sway=0,swayVel=0,previousInput=-.35,inputVel=0,acc=0,lastTime=null,lastX=null,lastY=null,settleUntil=0,oldW=0,oldH=0,lift=0,liftVel=0;
 const band=(b,input,amount,freq,h)=>{const vel=(input-b.last)/h,drive=(vel-b.vel)/h;b.last=input;b.vel=vel;const w=2*Math.PI*freq;b.v+=(-w*w*b.x-2*.28*w*b.v-amount*drive)*h;b.x=clamp(b.x+b.v*h,.3);};
 return {canvas,setColor:createGarmentColorUpdater(colorParts),
  render(width,height,time,x=0,y=0,rotation=-.35){
   const dt=lastTime===null?1/60:Math.max(1/240,Math.min(1/30,(time-lastTime)/1000));lastTime=time;
   const vx=lastX===null?0:(x-lastX)/dt,vy=lastY===null?0:(y-lastY)/dt;lastX=x;lastY=y;
   if(Math.abs(vx)+Math.abs(vy)>1||Math.abs(rotation-yaw)>.002)settleUntil=time+1600;
   const goal=rotation+clamp(vx*.001,.8),liftGoal=clamp(Math.max(0,vy)/Math.max(innerHeight,1)*.3,.6);
   acc+=dt;while(acc>=1/120){const h=1/120;yaw+=(goal-yaw)*(1-Math.exp(-h/.12));const velocity=(yaw-previousInput)/h,drive=(velocity-inputVel)/h;previousInput=yaw;inputVel=velocity;const w=2*Math.PI*1.2;swayVel+=(-w*w*sway-2*.28*w*swayVel-.8*drive)*h;sway=clamp(sway+swayVel*h,.45);const body=yaw+sway;band(bands.belly,body,.55,1.3,h);band(bands.waist,body+bands.belly.x,.22,1.1,h);band(bands.collar,body,.75,1.8,h);const wl=2*Math.PI*1.6;liftVel+=(-wl*wl*(lift-liftGoal)-2*.35*wl*liftVel)*h;lift+=liftVel*h;springs.lift=lift;pivot.rotation.y=body;rig.belly.rotation.y=bands.belly.x;rig.waist.rotation.y=bands.waist.x;rig.collar.rotation.y=bands.collar.x;updateRigWorld(pivot,rig);springs.step(h);acc-=h;}
   if(width!==oldW||height!==oldH){oldW=width;oldH=height;renderer.setSize(width,height,false);camera.aspect=width/height;const fitHeight=Math.max(measure.H*1.18,(measure.left.cuff.distanceTo(measure.right.cuff)+.15)/camera.aspect);camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(fitHeight/2/camera.position.z));camera.updateProjectionMatrix();}
   renderer.render(scene,camera);return time<settleUntil;
  },
  dispose(){for(const item of resources)item.dispose();for(const item of textures.values())item.dispose();rig.skeleton.dispose();env.dispose();renderer.dispose();renderer.forceContextLoss();}
 };
}
