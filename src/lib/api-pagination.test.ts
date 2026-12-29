import { parseBoundedInteger, parsePaginationParams } from "./api-pagination";

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) {
    throw new Error(`Pagination test failed: ${label}. Expected ${expected}, received ${actual}`);
  }
}

assertEqual(parseBoundedInteger(null, 25, 1, 100), 25, "uses the default for missing input");
assertEqual(parseBoundedInteger("", 25, 1, 100), 25, "uses the default for empty input");
assertEqual(parseBoundedInteger("not-a-number", 25, 1, 100), 25, "uses the default for invalid input");
assertEqual(parseBoundedInteger("Infinity", 25, 1, 100), 25, "rejects non-finite input");
assertEqual(parseBoundedInteger("-8", 25, 1, 100), 1, "clamps page size to its minimum");
assertEqual(parseBoundedInteger("999999", 25, 1, 100), 100, "clamps page size to its maximum");
assertEqual(parseBoundedInteger("12.9", 25, 1, 100), 12, "normalizes decimals to integers");

const params = parsePaginationParams(new URLSearchParams("limit=5000&offset=-2"));
assertEqual(params.limit, 100, "caps requested page size");
assertEqual(params.offset, 0, "prevents negative database offsets");

const zeroLimit = parsePaginationParams(new URLSearchParams("limit=0"));
assertEqual(zeroLimit.limit, 100, "maps legacy zero-as-unbounded requests to the bounded default");

const defaults = parsePaginationParams(new URLSearchParams());
assertEqual(defaults.limit, 100, "uses the default page size");
assertEqual(defaults.offset, 0, "uses the default offset");

const bounded = parsePaginationParams(new URLSearchParams("limit=20&offset=200000"));
assertEqual(bounded.limit, 20, "preserves valid page size");
assertEqual(bounded.offset, 100_000, "caps extreme offsets");

console.log("API pagination tests passed.");
