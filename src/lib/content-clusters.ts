import type { BlogPost, BuyingGuide, Category, Product } from '@/lib/types';
import { getSearchIndexableBlogPosts, getSearchIndexableCategories, getSearchIndexableGuides, getSearchIndexableProducts } from '@/lib/search-indexability';

function normalized(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function tagSet(values: string[]): Set<string> {
  return new Set(values.map(normalized).filter((value) => value.length > 1));
}
function overlap(left: Set<string>, right: Set<string>): number {
  let count = 0;
  for (const value of left) if (right.has(value)) count += 1;
  return count;
}
function guideProducts(guide: BuyingGuide, products: Product[]): Product[] {
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  return guide.recommendedProducts.map((slug) => bySlug.get(slug)).filter((product): product is Product => Boolean(product));
}

/** Contextual blog-to-guide recommendations based on category and explicit guide product tags. */
export function getRelatedGuidesForBlogPost(
  post: BlogPost,
  guides: BuyingGuide[],
  products: Product[],
  categories: Category[],
  limit = 3,
): BuyingGuide[] {
  const category = categories.find((item) => normalized(item.name) === normalized(post.category));
  const postTags = tagSet(post.tags);
  return guides.map((guide) => {
    const linkedProducts = guideProducts(guide, products);
    const productTags = tagSet(linkedProducts.flatMap((product) => [...product.tags, ...product.bestFor]));
    const sharedTags = overlap(postTags, productTags);
    const categoryMatch = Boolean(category && guide.categorySlug === category.slug);
    const score = sharedTags * 2 + (categoryMatch ? 3 : 0);
    return { guide, score };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.guide.title.localeCompare(b.guide.title))
    .slice(0, Math.max(0, limit)).map((item) => item.guide);
}

/** Contextual guide-to-article links use actual recommended product tags, not a manually maintained slug map. */
export function getRelatedBlogPostsForGuide(
  guide: BuyingGuide,
  posts: BlogPost[],
  products: Product[],
  limit = 3,
): BlogPost[] {
  const linkedProducts = guideProducts(guide, products);
  const productTags = tagSet(linkedProducts.flatMap((product) => [...product.tags, ...product.bestFor]));
  return posts.map((post) => {
    const sharedTags = overlap(tagSet(post.tags), productTags);
    const categoryMatch = normalized(post.category) === normalized(guide.category);
    return { post, score: sharedTags * 2 + (categoryMatch ? 3 : 0) };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.post.updatedAt.localeCompare(a.post.updatedAt))
    .slice(0, Math.max(0, limit)).map((item) => item.post);
}

/** Product pages link to articles only where category or recorded product tags support the relationship. */
export function getRelatedBlogPostsForProduct(product: Product, posts: BlogPost[], limit = 3): BlogPost[] {
  const productTags = tagSet([...product.tags, ...product.bestFor]);
  return posts.map((post) => {
    const sharedTags = overlap(tagSet(post.tags), productTags);
    const categoryMatch = normalized(post.category) === normalized(product.category);
    return { post, score: sharedTags * 2 + (categoryMatch ? 3 : 0) };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.post.updatedAt.localeCompare(a.post.updatedAt))
    .slice(0, Math.max(0, limit)).map((item) => item.post);
}

export interface ContentClusterSummary {
  categorySlug: string;
  categoryName: string;
  productCount: number;
  guideCount: number;
  articleCount: number;
  connected: boolean;
}

/** Category hub articles are ranked by shared tags with products actually listed in that category. */
export function getRelatedBlogPostsForCategory(
  categorySlug: string,
  categoryName: string,
  posts: BlogPost[],
  products: Product[],
  limit = 4,
): BlogPost[] {
  const categoryProducts = products.filter((product) => product.categorySlug === categorySlug);
  const productTags = tagSet(categoryProducts.flatMap((product) => [...product.tags, ...product.bestFor]));
  return posts.map((post) => {
    const sharedTags = overlap(tagSet(post.tags), productTags);
    const categoryMatch = normalized(post.category) === normalized(categoryName);
    return { post, score: sharedTags * 2 + (categoryMatch ? 3 : 0) };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.post.updatedAt.localeCompare(a.post.updatedAt))
    .slice(0, Math.max(0, limit)).map((item) => item.post);
}

/** Summarize existing content coverage without generating thin pages or inventing content. */
export function buildContentClusterSummaries(
  categories: Category[],
  products: Product[],
  guides: BuyingGuide[],
  posts: BlogPost[],
): ContentClusterSummary[] {
  return categories.map((category) => {
    const categoryProducts = products.filter((product) => product.categorySlug === category.slug);
    const productSlugs = new Set(categoryProducts.map((product) => product.slug));
    const categoryGuides = guides.filter((guide) => guide.categorySlug === category.slug && guide.recommendedProducts.some((slug) => productSlugs.has(slug)));
    const categoryArticles = posts.filter((post) => normalized(post.category) === normalized(category.name));
    return {
      categorySlug: category.slug,
      categoryName: category.name,
      productCount: categoryProducts.length,
      guideCount: categoryGuides.length,
      articleCount: categoryArticles.length,
      connected: categoryProducts.length > 0 && (categoryGuides.length > 0 || categoryArticles.length > 0),
    };
  });
}

/** Reports disconnected content references for CI; warnings are returned rather than silently repaired. */
export function auditContentClusterGraph(
  categories: Category[],
  products: Product[],
  guides: BuyingGuide[],
  posts: BlogPost[],
): string[] {
  const findings: string[] = [];
  const categoryByName = new Map(categories.map((category) => [normalized(category.name), category]));
  const productBySlug = new Map(products.map((product) => [product.slug, product]));
  for (const guide of guides) {
    if (!categories.some((category) => category.slug === guide.categorySlug)) findings.push(`Guide ${guide.slug} has no matching category hub.`);
    for (const slug of guide.recommendedProducts) {
      const product = productBySlug.get(slug);
      if (!product) findings.push(`Guide ${guide.slug} references missing product ${slug}.`);
    }
  }
  for (const post of posts) {
    if (!categoryByName.has(normalized(post.category))) findings.push(`Article ${post.slug} has no category hub for ${post.category}.`);
  }
  return findings;
}


export interface ContentClusterOpportunity {
  path: string;
  title: string;
  kind: 'missing-guide' | 'missing-article' | 'missing-both';
  priority: number;
  reason: string;
  recommendedAction: string;
  evidence: string[];
  productCount: number;
  guideCount: number;
  articleCount: number;
}

/**
 * Finds category clusters with enough eligible products to support useful editorial
 * coverage, but a missing buying-guide or supporting-article layer. It never creates
 * pages or treats thin/ineligible records as evidence of a healthy cluster.
 */
export function buildContentClusterOpportunities(input: {
  categories: Category[];
  products: Product[];
  guides: BuyingGuide[];
  posts: BlogPost[];
}): ContentClusterOpportunity[] {
  const products = getSearchIndexableProducts(input.products);
  const categories = getSearchIndexableCategories(input.categories, products);
  const guides = getSearchIndexableGuides(input.guides, products);
  const posts = getSearchIndexableBlogPosts(input.posts);
  const opportunities: ContentClusterOpportunity[] = [];

  for (const category of categories) {
    const categoryProducts = products.filter((product) => product.categorySlug === category.slug);
    if (categoryProducts.length < 2) continue;
    const productSlugs = new Set(categoryProducts.map((product) => product.slug));
    const categoryGuides = guides.filter((guide) =>
      guide.categorySlug === category.slug && guide.recommendedProducts.some((slug) => productSlugs.has(slug)),
    );
    const categoryArticles = getRelatedBlogPostsForCategory(
      category.slug, category.name, posts, categoryProducts, 100,
    );
    const missingGuide = categoryGuides.length === 0;
    const missingArticle = categoryArticles.length === 0;
    if (!missingGuide && !missingArticle) continue;

    const kind: ContentClusterOpportunity['kind'] = missingGuide && missingArticle
      ? 'missing-both' : missingGuide ? 'missing-guide' : 'missing-article';
    const priority = kind === 'missing-both' ? 72 : kind === 'missing-guide' ? 66 : 58;
    const missing = [
      ...(missingGuide ? ['buying guide'] : []),
      ...(missingArticle ? ['supporting article'] : []),
    ];
    opportunities.push({
      path: '/categories/' + category.slug,
      title: category.name,
      kind,
      priority,
      reason: category.name + ' has ' + categoryProducts.length + ' eligible products but lacks a relevant ' + missing.join(' and ') + ' layer in its content cluster.',
      recommendedAction: kind === 'missing-both'
        ? 'Review the category search intent. Create a genuinely useful buying guide grounded in the listed products, then add a distinct supporting article only if it answers a separate reader question. Do not publish thin or repetitive pages.'
        : missingGuide
          ? 'Create a decision-led buying guide using verified product specifications, meaningful trade-offs and clear audience fit. Link only products that genuinely belong in the guide.'
          : 'Create a distinct supporting article that answers a real question related to this category and its products. Add contextual links to the relevant guide and products; avoid rewriting existing material.',
      evidence: [
        'Eligible products in category: ' + categoryProducts.length,
        'Relevant indexable buying guides: ' + categoryGuides.length,
        'Relevant indexable articles: ' + categoryArticles.length,
        'Opportunity: ' + missing.join(' and '),
      ],
      productCount: categoryProducts.length,
      guideCount: categoryGuides.length,
      articleCount: categoryArticles.length,
    });
  }

  return opportunities.sort((a, b) => b.priority - a.priority || b.productCount - a.productCount || a.path.localeCompare(b.path));
}
