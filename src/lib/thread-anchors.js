// Two live DOM anchors replace the beginning of the saved route. Later bends
// remain saved as before; the story still stops and packs at the second anchor.
export function anchorThreadStart(points,first,second){
 const start=points[0],firstY=first.y,span=second.y-firstY;
 return [start,[points[1][0],start[1]+(firstY-start[1])*.35],
  [first.x,start[1]+(firstY-start[1])*.65],[first.x,firstY],
  [first.x,firstY+span*.35],[second.x,second.y-span*.35],
  [second.x,second.y],...points.slice(4)];
}
