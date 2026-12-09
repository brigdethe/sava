import { responsiveImage } from "../lib/imageAssets.js";
import OutfitHero from "./OutfitHero.jsx";
import StatueDoodles from "./StatueDoodles.jsx";
import { useEffect, useRef, useState } from "react";
import { navigateShop } from "../lib/navigation.js";
import { useScrollEntrance } from "../lib/useScrollEntrance.js";
import "./category-cards.css";

const imagePath = (name) =>
  name.startsWith("/") || name.startsWith("https://")
    ? name
    : `/assets/ecom/shop/${name}.png`;
export function SeasonalDrop() {
  return (
    <section
      id="seasonal"
      className="seasonal-section seasonal-outfit-section"
      data-startup-background=""
      aria-label="Seasonal outfits"
    >
      <div id="outfits" className="seasonal-outfits">
        <OutfitHero
          pathCropSlot
          intro={false}
          shoes={[]}
          backgroundColor="transparent"
          showFlavourName={false}
          autoShuffle={0}
          topInset={0}
          topSpace={88}
          topSpaceMobile={128}
          lookScale={1}
          footerMode={true}
        />
      </div>
    </section>
  );
}
const legacyCategories = [
  {
    id: "men",
    name: "For Men",
    image: "https://ik.imagekit.io/fqsfbn5ad/unnamed.png",
    href: "#outfits",
  },
  {
    id: "women",
    name: "For Women",
    image: "https://ik.imagekit.io/fqsfbn5ad/category-women.png_0be1abd9.png",
    href: "#outfits",
  },
  {
    id: "kids",
    label: "FOR KIDS",
    title: "Comfort For Every Adventure",
    image: "https://ik.imagekit.io/fqsfbn5ad/sava-women-linen-set.webp",
    href: "#kids-puffer",
  },
];
const editorialCategories = [
  {
    id: "men",
    slot: "one",
    audience: "Men",
    name: "For Men",
    image: "/assets/final/unnamed.png",
    width: 896,
    height: 1200,
  },
  {
    id: "shirts",
    slot: "three",
    audience: "Women",
    collection: "Shirts",
    name: "Shirts",
    image: "/assets/final/holiday-cutout-shirt.webp",
    width: 1100,
    height: 1204,
  },
  {
    id: "women",
    slot: "two",
    audience: "Women",
    name: "For Women",
    image: "/assets/final/category-women.webp",
    width: 896,
    height: 1200,
  },
  {
    id: "everyone",
    slot: "five",
    audience: "Unisex",
    name: "For Everyone",
    image: "/assets/final/sava-women-linen-set.webp",
    width: 1600,
    height: 2400,
  },
  {
    id: "zipups",
    slot: "six",
    audience: "Men",
    collection: "Zip-ups",
    name: "Zip-ups",
    image: "/assets/final/category-zipup.webp",
    width: 795,
    height: 1000,
  },
  {
    id: "kids",
    slot: "seven",
    audience: "Kids",
    name: "Kids",
    image: "/assets/ecom/shop/category-kids.png",
    width: 800,
    height: 1066,
  },
];
// Same card as the holiday deals: picture on grey, one info row below.
function EditorialCategoryCard({ category }) {
  const href = `#shop/${category.audience}${category.collection ? `?collection=${encodeURIComponent(category.collection)}` : ""}`;
  return (
    <article
      className={`holiday-product-tile holiday-product-card category-tile category-tile-${category.id} category-slot-${category.slot}`}
      aria-label={category.name}
    >
      <div className="holiday-product-art">
        <img
          {...responsiveImage(category.image, "(max-width: 809px) 50vw, 32vw")}
          alt=""
          width={category.width}
          height={category.height}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="holiday-product-info">
        <div className="holiday-product-heading category-tile-row">
          <h3>{category.name}</h3>
          <a
            className="category-tile-shop"
            href={href}
            aria-label={`Shop ${category.name}`}
            onClick={(event) => {
              event.preventDefault();
              navigateShop({
                audience: category.audience,
                collection: category.collection || null,
                query: "",
                entrySearch: "",
                selected: null,
              });
            }}
          >
            Shop
          </a>
        </div>
      </div>
    </article>
  );
}
const audienceButtons = ["Men", "Women"];
const shopAudience = (audience) => (event) => {
  event.preventDefault();
  navigateShop({ audience, collection: null, query: "", entrySearch: "", selected: null });
};
// Final statue pose per device. Live-tunable in development.
// Statue pose per device, tuned live and saved 2026-12-09.
const STATUE_POSE = {
  desktop: { size: 1.54, x: 0, y: -451, finalTilt: 0 },
  phone: { size: 1.31, x: 8.5, y: -212, finalTilt: 0 },
};
const phoneQuery = "(max-width:809px)";
function useDeviceProfile() {
  const [profile, setProfile] = useState(() => (matchMedia(phoneQuery).matches ? "phone" : "desktop"));
  useEffect(() => {
    const query = matchMedia(phoneQuery);
    const change = () => setProfile(query.matches ? "phone" : "desktop");
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return profile;
}
// Mirror of the holiday deals layout: buttons and statue on the left,
// statue slides in from the left.
function EditorialCategories() {
  const section = useRef(null);
  const statue = useRef(null);
  const profile = useDeviceProfile();
  const pose = STATUE_POSE[profile];
  useScrollEntrance({
    imageRef: statue,
    hostRef: section,
    side: "left",
    baseY: pose.y,
    baseXVw: pose.x,
    scale: pose.size,
    finalTilt: pose.finalTilt,
  });
  return (
    <section
      ref={section}
      id="categories"
      className="categories-section categories-editorial categories-mirror"
      style={{
        "--statue-x": `${pose.x}vw`,
        "--statue-y": `${pose.y}px`,
        "--statue-scale": pose.size,
      }}
      aria-labelledby="categories-title"
    >
      <h2 id="categories-title">
        <span><span data-loop-word="shop">shop</span> by</span>
        <span>categories</span>
      </h2>
      <div className="categories-mirror-grid">
        {editorialCategories.map((category) => (
          <EditorialCategoryCard key={category.id} category={category} />
        ))}
          <div className="categories-mirror-buttons">
          {audienceButtons.map((audience) => {
            const label = `shop ${audience.toLowerCase()}`;
            return (
              <a
                key={audience}
                className="holiday-shop-link"
                href={`#shop/${audience}`}
                aria-label={`Shop ${audience}`}
                data-label={label}
                onClick={shopAudience(audience)}
              >
                <span aria-hidden="true">{label}</span>
              </a>
            );
          })}
        </div>
      </div>
      <div className="categories-mirror-clip">
        <img
          ref={statue}
          className="categories-mirror-image"
          {...responsiveImage("https://ik.imagekit.io/fqsfbn5ad/final/useher", "(max-width: 809px) 90vw, 50vw")}
          alt="Classical statue wearing sunglasses and a crop top, holding a shopping bag"
          width="864"
          height="1152"
          decoding="async"
        />
        <StatueDoodles imageRef={statue} variant="dr" />
      </div>
    </section>
  );
}
export function ShopCategories({ editorial = false }) {
  const [gridHeight, setGridHeight] = useState(null);
  useEffect(() => {
    if (editorial) return;
    const source = document.querySelector(".seasonal-layout");
    if (!source) return;
    const observer = new ResizeObserver(([entry]) =>
      setGridHeight(entry.contentRect.height),
    );
    observer.observe(source);
    return () => observer.disconnect();
  }, [editorial]);
  if (editorial) return <EditorialCategories />;
  return (
    <section
      id="categories"
      className="categories-section"
      aria-labelledby="categories-title"
    >
      <h2 id="categories-title">Shop by Categories</h2>
      <div
        className="categories-grid"
        style={gridHeight ? { height: gridHeight } : undefined}
      >
        {legacyCategories.map((category) => (
          <article
            className={`category-card category-${category.id}`}
            key={category.id}
          >
            <img
              {...responsiveImage(imagePath(category.image), "(max-width: 809px) 50vw, 32vw")}
              alt=""
              width={category.id === "kids" ? 1600 : 896}
              height={category.id === "kids" ? 2400 : 1200}
              loading="lazy"
              decoding="async"
            />
            <div className="category-copy">
              <p>{category.label}</p>
              <h3>{category.title}</h3>
              <a
                className="shop-button shop-button-dark"
                href={category.href}
                aria-label={`Shop ${category.id}`}
                onClick={() => {
                  if (category.id !== "kids")
                    window.dispatchEvent(
                      new CustomEvent("sava-outfit-audience", {
                        detail: category.id,
                      }),
                    );
                }}
              >
                Shop Now
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
