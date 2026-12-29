import { buildCatalogueBrands } from "./catalogue-brands";
import type { Brand, Product } from "./types";

const known: Brand = {
  slug: "anker",
  name: "Anker",
  logo: "/images/anker.svg",
  description: "Curated Anker brand profile.",
  categories: ["travel-gadgets"],
  productCount: 4,
};
const products = [
  { brandSlug: "anker", brand: "Anker", categorySlug: "travel-gadgets" },
  { brandSlug: "new-brand", brand: "New Brand", categorySlug: "audio" },
  { brandSlug: "new-brand", brand: "New Brand", categorySlug: "travel-gear" },
  { brandSlug: "", brand: "Unassigned", categorySlug: "audio" },
] as Pick<Product, "brandSlug" | "brand" | "categorySlug">[];

const result = buildCatalogueBrands([known], products);
if (result.length !== 2) throw new Error("Only missing product brands should be generated.");
if (result[0] !== known) throw new Error("Curated brand records must be preserved unchanged.");
const generated = result.find((brand) => brand.slug === "new-brand");
if (!generated) throw new Error("A product-referenced missing brand should receive a catalogue hub.");
if (generated.productCount !== 2) throw new Error("Generated brand counts must match grouped catalogue products.");
if (generated.categories.join(",") !== "audio,travel-gear") throw new Error("Generated brand categories should be unique and catalogue-derived.");
if (generated.logo !== "" || generated.website || generated.founded || generated.headquarters) {
  throw new Error("Generated brand hubs must not invent logos, official websites, dates, or locations.");
}
if (!generated.description.includes("currently listed")) {
  throw new Error("Generated descriptions must clearly describe catalogue coverage only.");
}

console.log("Catalogue brand coverage tests passed.");
