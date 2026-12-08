import OutfitHero from "./OutfitHero.jsx";

export default function Footer() {
  return <footer id="footer" className="sava-footer">
    <div className="sava-footer-wordmark"><a href="#hero" aria-label="SavaKlodin home">SavaKlodin</a></div>
    <div className="sava-footer-info">
      <nav className="sava-footer-links" aria-label="Footer navigation">
        <div><a href="#hero">Home</a><a href="#seasonal">New arrivals</a><a href="#categories">Collections</a></div>
        <div><a href="#accessories">The holiday edit</a><a href="#seasonal">Seasonal drops</a><a href="#categories">Shop by categories</a></div>
      </nav>
      <div className="sava-footer-note"><p>Good clothes. Your own way.</p><p>Discover everyday essentials, standout pieces and a little something unexpected.</p><a href="#seasonal">Explore the latest collection ↗</a></div>
      <div className="sava-footer-legal"><span>© {new Date().getFullYear()} SavaKlodin</span><a href="#hero">Back to top ↑</a></div>
    </div>
    <div className="sava-footer-showcase footer-outfit-showcase">
      <div id="outfits" className="footer-outfits"><OutfitHero shoes={[]} backgroundColor="transparent" showFlavourName={false} autoShuffle={0} topInset={0} topSpace={24} topSpaceMobile={24} lookScale={1.15} footerMode={true} /></div>
    </div>
  </footer>;
}

