import { navigateShop } from "../lib/navigation.js";

const categories = [
  { name: "Men", audience: "Men" },
  { name: "Women", audience: "Women" },
  { name: "Kids", audience: "Kids" },
  { name: "Shirts", audience: "Men", collection: "Shirts" },
  { name: "Trousers", audience: "Men", collection: "Trousers" },
  { name: "Dresses", audience: "Women", collection: "Dresses" },
  { name: "Knitwear", audience: "Unisex", collection: "Knitwear" },
  { name: "Zip-ups", audience: "Men", collection: "Zip-ups" },
  { name: "T-shirts", audience: "Unisex", collection: "T-shirts" },
  { name: "Polos", audience: "Men", collection: "Polos" },
  { name: "Twofers", audience: "Women", collection: "Twofers" },
  { name: "Matching sets", audience: "Unisex", collection: "Matching sets" },
  { name: "Jeans", audience: "Men", collection: "Jeans" },
  { name: "Jackets", audience: "Men", collection: "Jackets" },
];

export default function CategoryLinks() {
  return (
    <nav className="category-index" aria-label="Shop by category">
      {categories.map((category) => {
        const href = `#shop/${category.audience}${category.collection ? `?collection=${encodeURIComponent(category.collection)}` : ""}`;
        return (
          <a
            className="category-index-link"
            href={href}
            key={category.name}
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
            <span
              className="category-index-label holiday-shop-link"
              data-label={category.name}
            >
              <span aria-hidden="true">{category.name}</span>
            </span>
          </a>
        );
      })}
    </nav>
  );
}
