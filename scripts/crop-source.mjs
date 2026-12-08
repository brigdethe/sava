// Build-time only: reproduce the original crop exactly, without a browser/GPU.
import fs from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {measureShirt,buildRig} from '../src/lib/garments/rig.js';
import {makeCropTop} from '../src/lib/garments/crop.js';

export async function buildCrop(){
 globalThis.self=globalThis;
 // Geometry generation never samples images. The exported materials/textures are
 // read from the original GLB separately, with their original bytes intact.
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
 const data=await fs.readFile(new URL('../public/assets/models/shirt-move/polo.glb',import.meta.url));
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const geoms={};
 gltf.scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.updateWorldMatrix(true,false);
  const geo=mesh.geometry.clone();
  for(const name of ['position','normal','uv','color']){
   const a=geo.attributes[name];if(!a)continue;
   const array=new Float32Array(a.count*a.itemSize);
   for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)array[i*a.itemSize+k]=a.getComponent(i,k);
   geo.setAttribute(name,new THREE.BufferAttribute(array,a.itemSize));
  }
  geo.applyMatrix4(mesh.matrixWorld);geoms[mesh.name]={geo,mat:mesh.material};
 });
 const extras=Object.entries(geoms).filter(([name])=>name!=='body').map(([,part])=>part.geo.attributes.position.array);
 const crop=makeCropTop(geoms,measureShirt(geoms.body.geo.attributes.position.array,extras));
 const rig=buildRig(crop.measure,{sleeveBones:5,hemChains:8,hemBones:3});
 for(const {geo} of Object.values(crop.geoms))rig.skinGeometry(geo);
 return crop;
}
