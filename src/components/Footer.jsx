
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
  </footer>;
}

