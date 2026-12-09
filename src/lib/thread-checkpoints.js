export const CHECKPOINT_SETTLE_MS=550;

// Only the packing stop consumes extra scroll. The first checkpoint flows
// directly into the next leg, with its spin completed during the approach.
export function checkpointScroll(raw,second,dwell){
 if(raw<=second)return raw;
 if(raw<=second+dwell)return second;
 return raw-dwell;
}

// Three turns while approaching the first stop, one on the second leg.
// Ease rotation at each anchor without locking the garment's travel position.
export function transitSpin(travel,first,second){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 if(travel<=first)return smooth(travel/Math.max(1,first))*Math.PI*6;
 return Math.PI*6+smooth((travel-first)/Math.max(1,second-first))*Math.PI*2;
}
