import { useEffect, useState } from "react";
export default function BrandStatement() {
  const [rotations] = useState(() => Array.from({ length: 6 }, (_, i) => (i % 2 ? 1 : -1) * (5 + Math.random() * 9)));
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive(index => (index + 1) % 6), 2400);
    return () => clearInterval(timer);
  }, []);
  return <section className="brand-statement" aria-labelledby="brand-statement-title">
    <h2 id="brand-statement-title" className="brand-statement-title">
      <span className="statement-line">We curate<span className="statement-tags" aria-hidden="true"><span>Everyday</span><span>Standout</span><span>Individual</span></span></span>
      <span className="statement-line">Pieces <span className="statement-media" aria-hidden="true">{["shirt", "tee", "dress", "cardigan", "sweatshirt", "trousers"].map((image, index) => <img key={image} className={`${index === active ? "is-current" : ""} reel-${image}`} src={`/assets/campaigns/components/${image}.png`} alt="" loading="lazy" style={{ "--frame": index, "--tilt": `${rotations[index]}deg` }} />)}</span> you’ll</span>
      <span className="statement-line">make your</span>
      <span className="statement-line">own<span className="statement-shirt-anchor"><img className="statement-fixed-shirt" src="/assets/campaigns/components/tee.png" alt="" aria-hidden="true" loading="lazy" /><span className="shirt-story-tag" aria-hidden="true">buy me</span></span></span>
    </h2>
    <p className="statement-caption">Everyday essentials. A little unexpected.<br /><span>Find your next favourite at SavaKlodin.</span></p>
  </section>;
}




