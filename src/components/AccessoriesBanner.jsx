const asset = name => `/assets/campaigns/components/${name}.png`;

export default function AccessoriesBanner() {
  return <section id="accessories" className="accessories-banner" aria-labelledby="accessories-title">
    <div className="accessories-products">
      <img className="campaign-shirt" src={asset("shirt")} alt="Ivory shirt" loading="lazy" />
      <img className="campaign-sweatshirt" src={asset("sweatshirt")} alt="Navy sweatshirt" loading="lazy" />
      <img className="campaign-dress" src={asset("dress")} alt="Burgundy sleeveless midi dress" loading="lazy" />
    </div>
    <div className="accessories-copy">
      <p>Starting at <span>₵4</span></p>
      <h2 id="accessories-title">Holiday Deals</h2>
      <a href="#seasonal">Shop Now</a>
    </div>
  </section>;
}

