export function LoopStrokeDefs({ prefix, path, width, height }) {
  return <>
    <mask id={`${prefix}-${path.id}-reveal`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
      <path className={`scroll-burst-${path.type} scroll-burst-reveal`} data-burst-reveal={path.id} d={path.d} stroke="white" pathLength="1" />
    </mask>
    {path.chunks.map((chunk, index) => <linearGradient key={index} id={`${prefix}-${path.id}-${index}`} gradientUnits="userSpaceOnUse" x1={chunk.start[0]} y1={chunk.start[1]} x2={chunk.end[0]} y2={chunk.end[1]}>
      {chunk.colors.map((color, stop) => <stop key={stop} offset={stop / 2} stopColor={color} />)}
    </linearGradient>)}
  </>;
}

export function LoopStroke({ prefix, path }) {
  return <g data-burst={path.id} mask={`url(#${prefix}-${path.id}-reveal)`}>
    {path.chunks.map((chunk, index) => <path key={index} className={`scroll-burst-${path.type} scroll-burst-color`} d={chunk.d} stroke={`url(#${prefix}-${path.id}-${index})`} pathLength="1" style={{ strokeLinecap: chunk.cap, "--chunk-end": chunk.revealEnd, "--chunk-span": chunk.revealEnd - chunk.revealStart }} />)}
  </g>;
}
