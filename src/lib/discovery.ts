import type { Brand, Category, Product } from '@/lib/types';

function normalizedSet(values: string[]): Set<string> {
  return new Set(values.map((value) => value.trim().toLowerCase()).filter(Boolean));
}

/** Rank products by explicit editorial links, shared brand, category and tags. */
export function rankRelatedProducts(current: Product, candidates: Product[], limit = 3): Product[] {
  return candidates
    .filter((candidate) => candidate.slug !== current.slug)
    .map((candidate) => {
      const sharedTags = [...normalizedSet(current.tags)].filter((tag) => normalizedSet(candidate.tags).has(tag)).length;
      const explicitlyLinked = current.relatedProducts.includes(candidate.slug) || candidate.relatedProducts.includes(current.slug);
      const score = (explicitlyLinked ? 100 : 0)
        + (candidate.brandSlug === current.brandSlug ? 20 : 0)
        + (candidate.categorySlug === current.categorySlug ? 10 : 0)
        + sharedTags * 3;
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.candidate.title.localeCompare(b.candidate.title))
    .slice(0, limit)
    .map((item) => item.candidate);
}

/** Rank category links using actual shared brands and product tags. */
export function rankRelatedCategories(currentSlug: string, categories: Category[], products: Product[], limit = 6): Category[] {
  const currentProducts = products.filter((product) => product.categorySlug === currentSlug);
  const currentBrands = normalizedSet(currentProducts.map((product) => product.brandSlug));
  const currentTags = normalizedSet(currentProducts.flatMap((product) => product.tags));

  return categories
    .filter((category) => category.slug !== currentSlug)
    .map((category) => {
      const candidates = products.filter((product) => product.categorySlug === category.slug);
      const candidateBrands = normalizedSet(candidates.map((product) => product.brandSlug));
      const candidateTags = normalizedSet(candidates.flatMap((product) => product.tags));
      const sharedBrands = [...currentBrands].filter((brand) => candidateBrands.has(brand)).length;
      const sharedTags = [...currentTags].filter((tag) => candidateTags.has(tag)).length;
      return { category, score: sharedBrands * 5 + sharedTags };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.category.name.localeCompare(b.category.name))
    .slice(0, limit)
    .map((item) => item.category);
}

/** Rank brands by the number of genuinely shared product categories. */
export function rankRelatedBrands(current: Brand, brands: Brand[], limit = 6): Brand[] {
  const currentCategories = normalizedSet(current.categories);
  return brands
    .filter((brand) => brand.slug !== current.slug)
    .map((brand) => ({
      brand,
      score: [...normalizedSet(brand.categories)].filter((category) => currentCategories.has(category)).length,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.brand.name.localeCompare(b.brand.name))
    .slice(0, limit)
    .map((item) => item.brand);
}
