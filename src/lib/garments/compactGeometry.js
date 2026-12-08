import {BufferAttribute} from 'three';

// Remove only vertices that no triangle references. Preserve triangle order,
// seams, normals, UVs and skinning values exactly; no welding or simplification.
export function compactGeometry(geometry){
 const index=geometry.index;
 if(!index)return geometry;
 const used=[...new Set(index.array)];
 if(used.length===geometry.attributes.position.count)return geometry;
 const remap=new Uint32Array(geometry.attributes.position.count);
 used.forEach((old,i)=>{remap[old]=i;});
 for(const [name,attribute] of Object.entries(geometry.attributes)){
  const array=new attribute.array.constructor(used.length*attribute.itemSize);
  used.forEach((old,i)=>array.set(attribute.array.subarray(old*attribute.itemSize,(old+1)*attribute.itemSize),i*attribute.itemSize));
  geometry.setAttribute(name,new BufferAttribute(array,attribute.itemSize,attribute.normalized));
 }
 const array=new index.array.constructor(index.count);
 for(let i=0;i<index.count;i++)array[i]=remap[index.array[i]];
 geometry.setIndex(new BufferAttribute(array,1));
 return geometry;
}
