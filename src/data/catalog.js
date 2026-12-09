import { seasonalProducts } from "./seasonal.js";
import { SHOW_MOCK_CATALOG, mockProducts } from "./mock/index.js";

// Everything the shop lists: the real products, plus the mock catalog while it is switched on.
export const catalogProducts = SHOW_MOCK_CATALOG ? [...seasonalProducts, ...mockProducts] : seasonalProducts;
