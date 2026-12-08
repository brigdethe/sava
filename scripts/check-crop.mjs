import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import * as THREE from 'three';
import {buildCrop} from './crop-source.mjs';
import {buildRig} from '../src/lib/garments/rig.js';
import {compactGeometry} from '../src/lib/garments/compactGeometry.js';
import {SpringSystem} from '../src/lib/garments/springs.js';
import {SpringSystem as Before} from './fixtures/crop-springs-reference.mjs';

const crop=await buildCrop();
const weightRig=buildRig(crop.measure,{sleeveBones:5,hemChains:8,hemBones:3});
let oldVertices=0,newVertices=0,oldBytes=0,newBytes=0;
for(const {geo} of Object.values(crop.geoms)){
 const old=geo.clone();oldVertices+=old.attributes.position.count;
 oldBytes+=Object.values(old.attributes).reduce((sum,a)=>sum+a.array.byteLength,0)+old.index.array.byteLength;
 compactGeometry(geo);
 weightRig.skinGeometry(geo);
 newVertices+=geo.attributes.position.count;
 newBytes+=Object.values(geo.attributes).reduce((sum,a)=>sum+a.array.byteLength,0)+geo.index.array.byteLength;
 assert.equal(geo.index.count,old.index.count);
 // Compare every triangle corner, including bone weights and normals.
 for(const [name,a] of Object.entries(geo.attributes)){
  const b=old.attributes[name];
  for(let i=0;i<geo.index.count;i++)for(let k=0;k<a.itemSize;k++)assert.equal(a.getComponent(geo.index.array[i],k),b.getComponent(old.index.array[i],k));
 }
}
function setup(Type){
 const rig=buildRig(crop.measure,{sleeveBones:5,hemChains:8,hemBones:3}),space=new THREE.Group();space.add(rig.root);space.updateMatrixWorld(true);
 const system=new Type(rig.chains,space,{sleeve:{mode:'lag',lagTime:.07,tipLag:.04,tipBend:.12,stiffness:.5,damping:.045,airDrag:.02,gravity:0,maxAngle:.7,tipStiff:6,tipMaxAngle:.04},hem:{stiffness:6,damping:.1,airDrag:.015,gravity:0,looseTip:.3,maxAngle:.1}});
 system.colliders.hemEllipse={a:crop.measure.torsoX*.82,bf:crop.measure.torsoZf*.82,bb:-crop.measure.torsoZb*.82};
 return {rig,space,system};
}
function step(s,i){
 s.space.rotation.y=Math.sin(i*.017)*2;s.space.position.y=Math.sin(i*.03)*.07;
 s.rig.belly.rotation.y=Math.sin(i*.013)*.2;s.system.lift=Math.max(0,Math.sin(i*.02))*.4;
 s.space.updateMatrixWorld(true);s.system.step(1/120);
}
const a=setup(Before),b=setup(SpringSystem);
for(let i=0;i<1200;i++){
 step(a,i);step(b,i);
 for(let j=0;j<a.rig.bones.length;j++)for(let k=0;k<16;k++)assert.ok(Math.abs(a.rig.bones[j].matrixWorld.elements[k]-b.rig.bones[j].matrixWorld.elements[k])<1e-12,`motion diverged at step ${i}, bone ${j}`);
}
function benchmark(Type){
 const s=setup(Type);for(let i=0;i<500;i++)step(s,i);
 const times=[];
 for(let run=0;run<7;run++){const start=performance.now();for(let i=0;i<2000;i++)step(s,i);times.push((performance.now()-start)/2000);}
 return times.sort((x,y)=>x-y)[3];
}
console.log(JSON.stringify({exactGeometry:true,motionStepsMatched:1200,oldVertices,newVertices,oldBytes,newBytes,physicsMillisecondsPerStep:{before:benchmark(Before),after:benchmark(SpringSystem)}},null,2));
