export const CHECKPOINT_SPIN_MS=1800;
export const CHECKPOINT_SETTLE_MS=550;

// Extra scroll distance is spent docked at each checkpoint, not travelling.
export function checkpointScroll(raw,first,second,dwell){
 if(raw<=first)return raw;
 if(raw<=first+dwell)return first;
 if(raw<=second+dwell)return raw-dwell;
 if(raw<=second+2*dwell)return second;
 return raw-2*dwell;
}

export function checkpointSpin(elapsed){
 const t=Math.max(0,Math.min(1,elapsed/CHECKPOINT_SPIN_MS));
 const eased=t<.5?4*t*t*t:1-((-2*t+2)**3)/2;
 return eased*Math.PI*6;
}
