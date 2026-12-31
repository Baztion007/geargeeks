import type { BlogPost, Brand, BuyingGuide, Category, Product } from '@/lib/types';

export type SearchIndexEntity = 'product' | 'category' | 'brand' | 'guide' | 'article';
export interface SearchIndexabilityItem {
  entity: SearchIndexEntity;
  slug: string;
  indexable: boolean;
  reasons: string[];
}
export interface SearchIndexabilityReport {
  generatedAt: string;
  totals: {
    pages: number;
    indexable: number;
    excluded: number;
    byEntity: Record<SearchIndexEntity, { total: number; indexable: number; excluded: number }>;
  };
  excluded: SearchIndexabilityItem[];
}

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const words = (value: string): number => value.trim().split(/\s+/).filter(Boolean).length;
const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ');

export function mergeCatalogueRecordsBySlug<T extends { slug: string }>(...groups: T[][]): T[] {
  const records = new Map<string, T>();
  for (const group of groups) {
    for (const record of group) {
      if (!record || !SAFE_SLUG.test(clean(record.slug))) continue;
      records.set(record.slug, { ...records.get(record.slug), ...record });
    }
  }
  return [...records.values()];
}

export function getProductIndexabilityReasons(product: Partial<Product>): string[] {
  const reasons: string[] = [];
  const slug = clean(product.slug);
  if (!SAFE_SLUG.test(slug)) reasons.push('Product slug is missing or not canonical.');
  if (clean(product.title).length < 8) reasons.push('Product title is missing or too short.');
  if (clean(product.excerpt).length < 40) reasons.push('Product summary is missing or too short.');
  if (clean(product.summary).length < 50) reasons.push('Research summary is missing or too short.');
  if (clean(product.fullReview).length < 150) reasons.push('Research overview is missing or too short.');
  if (words([
    clean(product.excerpt), clean(product.summary), clean(product.fullReview),
    clean(product.whoIsItFor), clean(product.whoShouldSkip),
    ...Object.values(product.features ?? {}).map(clean),
    ...Object.values(product.specifications ?? {}).map(clean),
  ].join(' ')) < 90) reasons.push('Page does not yet contain 90 words of useful product-specific information.');
  if (!clean(product.image)) reasons.push('Primary product image is missing.');
  if (!SAFE_SLUG.test(clean(product.categorySlug))) reasons.push('Product has no valid category assignment.');
  if (!SAFE_SLUG.test(clean(product.brandSlug)) || clean(product.brandSlug) === 'unknown' || !clean(product.brand)) {
    reasons.push('Product has no reliable brand identity.');
  }
  const details = [
    ...Object.values(product.features ?? {}).map(clean),
    ...Object.values(product.specifications ?? {}).map(clean),
  ];
  if (!details.some(Boolean)) reasons.push('Product-specific features or specifications are missing.');
  return reasons;
}

export function isSearchIndexableProduct(product: Partial<Product>): boolean {\n  return getProductIndexabilityReasons(product).length === 0;\n}\n\nexport function getSearchIndexableProducts(products: Product[]): Product[] {
  const result: Product[] = [];
  const slugs = new Set<string>();
  const identities = new Set<string>();
  for (const product of products) {
    if (getProductIndexabilityReasons(product).length) continue;
    const slug = clean(product.slug);
    const asin = clean(product.asin).toUpperCase();
    const identity = /^[A-Z0-9]{10}$/.test(asin)
      ? `asin:${asin}`
      : `title:${normalize(clean(product.title))}|${clean(product.brandSlug)}`;
    if (slugs.has(slug) || identities.has(identity)) continue;
    slugs.add(slug);
    identities.add(identity);
    result.push(product);
  }
  return result;
}

export function getSearchIndexableCategories(categories: Category[], products: Product[]): Category[] {
  const available = new Set(getSearchIndexableProducts(products).map((product) => product.categorySlug));
  return mergeCatalogueRecordsBySlug(categories)
    .filter((category) => available.has(category.slug) && clean(category.name).length > 1 && clean(category.description).length >= 40)
    .map((category) => ({ ...category, productCount: products.filter((product) => product.categorySlug === category.slug && !getProductIndexabilityReasons(product).length).length }));
}

export function getSearchIndexableBrands(brands: Brand[], products: Product[]): Brand[] {
  const available = new Set(getSearchIndexableProducts(products).map((product) => product.brandSlug));
  return mergeCatalogueRecordsBySlug(brands)
    .filter((brand) => brand.slug !== 'unknown' && available.has(brand.slug) && clean(brand.name).length > 1 && clean(brand.description).length >= 40);
}

export function getSearchIndexableGuides(guides: BuyingGuide[], products: Product[]): BuyingGuide[] {
  const available = new Set(getSearchIndexableProducts(products).map((product) => product.slug));
  return guides.filter((guide) => SAFE_SLUG.test(clean(guide.slug))
    && clean(guide.title).length >= 12
    && clean(guide.excerpt).length >= 40
    && words(clean(guide.introduction)) >= 80
    && guide.recommendedProducts.some((slug) => available.has(slug)));
}

export function getSearchIndexableBlogPosts(posts: BlogPost[]): BlogPost[] {
  return mergeCatalogueRecordsBySlug(posts)
    .filter((post) => clean(post.title).length >= 12
      && clean(post.excerpt).length >= 40
      && words(clean(post.content)) >= 150);
}

function item(entity: SearchIndexEntity, slug: string, reasons: string[]): SearchIndexabilityItem {
  return { entity, slug, indexable: reasons.length === 0, reasons };
}

export function buildSearchIndexabilityReport(input: {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  guides: BuyingGuide[];
  posts: BlogPost[];
  generatedAt?: string;
}): SearchIndexabilityReport {
  const eligibleProducts = getSearchIndexableProducts(input.products);
  const eligibleCategories = getSearchIndexableCategories(input.categories, eligibleProducts);
  const eligibleBrands = getSearchIndexableBrands(input.brands, eligibleProducts);
  const eligibleGuides = getSearchIndexableGuides(input.guides, eligibleProducts);
  const eligiblePosts = getSearchIndexableBlogPosts(input.posts);
  const eligibleSlugs = {
    product: new Set(eligibleProducts.map((entry) => entry.slug)),
    category: new Set(eligibleCategories.map((entry) => entry.slug)),
    brand: new Set(eligibleBrands.map((entry) => entry.slug)),
    guide: new Set(eligibleGuides.map((entry) => entry.slug)),
    article: new Set(eligiblePosts.map((entry) => entry.slug)),
  };
  const items: SearchIndexabilityItem[] = [
    ...input.products.map((product) => {
      const reasons = getProductIndexabilityReasons(product);
      if (!reasons.length && !eligibleSlugs.product.has(product.slug)) reasons.push('Duplicate product identity; keep one canonical catalogue URL.');
      return item('product', product.slug, reasons);
    }),
    ...input.categories.map((category) => item('category', category.slug,
      eligibleSlugs.category.has(category.slug) ? [] : ['Category has no eligible product inventory or useful category description.'])),
    ...input.brands.map((brand) => item('brand', brand.slug,
      eligibleSlugs.brand.has(brand.slug) ? [] : ['Brand has no eligible products or uses a placeholder brand identity.'])),
    ...input.guides.map((guide) => item('guide', guide.slug,
      eligibleSlugs.guide.has(guide.slug) ? [] : ['Guide needs substantive editorial content and at least one eligible catalogue product.'])),
    ...input.posts.map((post) => item('article', post.slug,
      eligibleSlugs.article.has(post.slug) ? [] : ['Article needs a valid title, summary and at least 150 words of useful content.'])),
  ];
  const entities: SearchIndexEntity[] = ['product', 'category', 'brand', 'guide', 'article'];
  const byEntity = Object.fromEntries(entities.map((entity) => {
    const rows = items.filter((entry) => entry.entity === entity);
    const indexable = rows.filter((entry) => entry.indexable).length;
    return [entity, { total: rows.length, indexable, excluded: rows.length - indexable }];
  })) as SearchIndexabilityReport['totals']['byEntity'];
  const indexable = items.filter((entry) => entry.indexable).length;
  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    totals: { pages: items.length, indexable, excluded: items.length - indexable, byEntity },
    excluded: items.filter((entry) => !entry.indexable),
  };
}
