import {BufferGeometry,Uint8BufferAttribute} from 'three';

export function packBoneIndices(geometry){
 const attribute=geometry.attributes.skinIndex;
 if(!attribute||attribute.array instanceof Uint8Array)return;
 // Keep larger rigs supported; the current crop uses only indices 0–37.
 if(attribute.array.some(index=>index>255))return;
 geometry.setAttribute('skinIndex',new Uint8BufferAttribute(attribute.array,attribute.itemSize));
}

// Per-viewer geometry ownership, but no copies of immutable prepared buffers.
// Disposal frees that renderer's GPU buffers, leaving the cached CPU data valid.
export function instanceGeometry(source){
 const geometry=new BufferGeometry();
 for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
 geometry.setIndex(source.index);
 geometry.boundingBox=source.boundingBox?.clone()??null;
 geometry.boundingSphere=source.boundingSphere?.clone()??null;
 return geometry;
}

// Spring joints update themselves parent-first. Only the five driving objects
// need current world matrices before each fixed physics step.
export function updateRigWorld(pivot,rig){
 pivot.updateWorldMatrix(true,false);
 rig.root.updateWorldMatrix(false,false);
 rig.belly.updateWorldMatrix(false,false);
 rig.waist.updateWorldMatrix(false,false);
 rig.collar.updateWorldMatrix(false,false);
}
