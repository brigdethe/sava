// Mock catalog for testing the shop at full size. Set SHOW_MOCK_CATALOG to false (or delete this folder
// and its import in catalog.js) once real products arrive.
import { womenMock } from "./women.js";
import { menMock } from "./men.js";
import { unisexPlusMock } from "./unisex-plus.js";
import { kidsMock } from "./kids.js";

export const SHOW_MOCK_CATALOG = true;
export const mockProducts = [...womenMock, ...menMock, ...unisexPlusMock, ...kidsMock];
