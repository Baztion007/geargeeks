import { blogPosts } from '../src/data/blog-posts';
import { extractArticleSections } from '../src/lib/editorial-utils';
import { brands } from '../src/data/brands';
import { buyingGuides } from '../src/data/buying-guides';
import { categories } from '../src/data/categories';
import { products } from '../src/data/products';
import { getProductAffiliateUrl, getProductCustomAffiliateUrl, isAllowedAmazonAffiliateUrl, isUsableAmazonAsin } from '../src/lib/affiliate';
import { auditProductResearch } from '../src/lib/product-research-evidence';
import { auditEditorialSources, getGuideEvidenceSources } from '../src/lib/editorial-evidence';
import { auditContentClusterGraph, buildContentClusterSummaries } from '../src/lib/content-clusters';
import { buildSeoQualityReport } from '../src/lib/seo-quality';
import { buildInternalDiscoveryGraph } from '../src/lib/internal-discovery-graph';
import { campaignPages } from '../src/data/campaign-pages';
import { getCampaignIndexabilityReasons } from '../src/lib/campaign-indexability';

type SlugRecord = { slug: string; title?: string; name?: string };

const errors: string[] = [];
const warn = (message: string) => errors.push(message);
const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_LOCAL_ASSET = /^\/(?!\/)[^?#\\\u0000-\u001f]+$/;

function checkUniqueSlugs(label: string, records: SlugRecord[]) {
  const seen = new Set<string>();
  for (const record of records) {
    const displayName = record.title ?? record.name ?? 'unknown';
    if (!record.slug?.trim()) warn(`${label}: "${displayName}" has an empty slug.`);
    else if (!SAFE_SLUG.test(record.slug)) warn(`${label}: "${displayName}" has a non-canonical slug "${record.slug}". Use lowercase letters, numbers, and single hyphens.`);
    if (seen.has(record.slug)) warn(`${label}: duplicate slug "${record.slug}".`);
    seen.add(record.slug);
  }
}

function checkRequired(label: string, records: Array<Record<string, unknown>>, fields: string[]) {
  for (const record of records) {
    for (const field of fields) {
      if (typeof record[field] !== 'string' || !(record[field] as string).trim()) {
        warn(`${label} "${String(record.slug ?? record.title ?? 'unknown')}" is missing ${field}.`);
      }
    }
  }
}

function checkDate(label: string, slug: string, value: string) {
  const parsed = new Date(value + "T00:00:00.000Z");
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
  if (!valid) warn(`${label} "${slug}" has an invalid YYYY-MM-DD date: "${value}".`);
}

function checkImage(label: string, slug: string, value: string) {
  if (SAFE_LOCAL_ASSET.test(value)) return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') warn(`${label} "${slug}" has a non-HTTPS image URL.`);
  } catch {
    warn(`${label} "${slug}" has an invalid image path or URL: "${value}".`);
  }
}

checkUniqueSlugs('Products', products);
checkUniqueSlugs('Categories', categories);
checkUniqueSlugs('Brands', brands);
checkUniqueSlugs('Buying guides', buyingGuides);
checkUniqueSlugs('Blog posts', blogPosts);
checkUniqueSlugs('Campaign pages', campaignPages);

checkRequired('Product', products as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'summary', 'image', 'fullReview', 'whoIsItFor', 'whoShouldSkip']);
checkRequired('Category', categories as unknown as Array<Record<string, unknown>>, ['name', 'description', 'image']);
checkRequired('Brand', brands as unknown as Array<Record<string, unknown>>, ['name', 'description', 'logo']);
checkRequired('Buying guide', buyingGuides as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'introduction', 'image']);
checkRequired('Blog post', blogPosts as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'content', 'image']);

const categorySlugs = new Set(categories.map((item) => item.slug));
const productSlugs = new Set(products.map((item) => item.slug));
const categoryNames = new Set(categories.map((item) => item.name.toLowerCase()));

const contentClusterFindings = auditContentClusterGraph(categories, products, buyingGuides, blogPosts);
for (const finding of contentClusterFindings) warn(`Content cluster integrity: ${finding}`);
const contentClusterSummaries = buildContentClusterSummaries(categories, products, buyingGuides, blogPosts);
const seoQualityReport = buildSeoQualityReport({ products, categories, guides: buyingGuides, posts: blogPosts });
for (const campaign of campaignPages) {
  for (const finding of getCampaignIndexabilityReasons(campaign, blogPosts, buyingGuides, categories)) warn(`Campaign "${campaign.slug}" indexability: ${finding}`);
}
const discoveryGraph = buildInternalDiscoveryGraph({ products, categories, brands, guides: buyingGuides, posts: blogPosts });
for (const issue of discoveryGraph.issues) console.warn(`Internal discovery ${issue.severity}: ${issue.path}: ${issue.message}`);
for (const issue of seoQualityReport.issues) if (issue.severity === 'error') warn(`SEO quality: ${issue.entity} "${issue.slug}": ${issue.message}`);

for (const product of products) {
  for (const finding of auditProductResearch(product)) {
    if (finding.severity === 'error') warn(`Product "${product.slug}" research integrity: ${finding.message}`);
  }
  if (!categorySlugs.has(product.categorySlug)) warn(`Product "${product.slug}" references missing category "${product.categorySlug}".`);
  for (const relatedSlug of product.relatedProducts) {
    if (!productSlugs.has(relatedSlug)) warn(`Product "${product.slug}" links to missing related product "${relatedSlug}".`);
  }
  checkDate('Product', product.slug, product.updatedAt);
  checkDate('Product', product.slug, product.publishedAt);
  checkImage('Product', product.slug, product.image);
  for (const image of product.gallery) checkImage('Product gallery', product.slug, image);
  if (!product.gallery.some((image) => typeof image === 'string' && image.trim())) warn(`Product "${product.slug}" is missing a usable gallery image reference.`);
  if (!Object.values(product.specifications ?? {}).some((value) => typeof value === 'string' && value.trim())) warn(`Product "${product.slug}" is missing model-specific specifications.`);
  if (product.merchant === 'amazon') {
    if (product.asin?.trim() && !isUsableAmazonAsin(product.asin)) warn(`Product \"${product.slug}\" has a malformed or placeholder ASIN; remove it until the exact product is verified.`);
    const destination = getProductAffiliateUrl({ merchant: 'amazon', productId: product.asin, productTitle: product.title, customUrl: getProductCustomAffiliateUrl(product) });
    if (!isAllowedAmazonAffiliateUrl(destination)) warn(`Product "${product.slug}" resolves to a non-Amazon affiliate destination.`);
    try {
      const url = new URL(destination);
      if (url.protocol !== 'https:') warn(`Product "${product.slug}" has a non-HTTPS Amazon destination.`);
      if (url.hostname === 'www.amazon.com' && url.pathname === '/dp/' + product.asin && !url.searchParams.has('tag')) warn(`Product "${product.slug}" direct Amazon destination is missing its affiliate tag.`);
      if (url.hostname === 'www.amazon.com' && url.pathname === '/s' && !url.searchParams.get('k')) warn(`Product "${product.slug}" fallback Amazon search is missing its product title.`);
    } catch {
      warn(`Product "${product.slug}" has an invalid effective Amazon destination.`);
    }
  }
}

for (const category of categories) checkImage('Category', category.slug, category.image);
for (const brand of brands) {
  for (const categorySlug of brand.categories) {
    if (!categorySlugs.has(categorySlug)) warn(`Brand "${brand.slug}" references missing category "${categorySlug}".`);
  }
  checkImage('Brand', brand.slug, brand.logo);
}

for (const guide of buyingGuides) {
  if (new Set(guide.recommendedProducts).size !== guide.recommendedProducts.length) warn(`Guide "${guide.slug}" contains duplicate recommended product links.`);
  if (!categorySlugs.has(guide.categorySlug)) warn(`Guide "${guide.slug}" references missing category "${guide.categorySlug}".`);
  for (const productSlug of guide.recommendedProducts) if (!productSlugs.has(productSlug)) warn(`Guide "${guide.slug}" references missing product "${productSlug}".`);
  checkDate('Buying guide', guide.slug, guide.updatedAt);
  checkImage('Buying guide', guide.slug, guide.image);
}

for (const guide of buyingGuides) {
  for (const finding of auditEditorialSources({ entity: 'guide', slug: guide.slug, body: [guide.introduction, ...guide.faq.map((item) => item.question + ' ' + item.answer), ...guide.decisionGuide.map((item) => item.recommendation + ' ' + item.reason)].join(' '), sources: getGuideEvidenceSources(guide, products) })) {
    if (finding.severity !== 'error') continue;
    warn(`Guide "${guide.slug}" evidence: ${finding.message}`);
  }
}
for (const post of blogPosts) {
  for (const finding of auditEditorialSources({ entity: 'article', slug: post.slug, body: post.content, sources: post.sources })) {
    if (finding.severity !== 'error') continue;
    warn(`Article "${post.slug}" evidence: ${finding.message}`);
  }
  if (!categoryNames.has(post.category.toLowerCase())) warn(`Blog post "${post.slug}" uses category "${post.category}" without a matching category hub.`);
  if (new Set(post.tags.map((tag) => tag.toLowerCase())).size !== post.tags.length) warn(`Blog post "${post.slug}" contains duplicate tags (case-insensitive).`);
  if (Date.parse(post.updatedAt) < Date.parse(post.publishedAt)) warn(`Blog post "${post.slug}" has updatedAt earlier than publishedAt.`);
  checkDate('Blog post', post.slug, post.publishedAt);
  checkDate('Blog post', post.slug, post.updatedAt);
  checkImage('Blog post', post.slug, post.image);
  if (!Number.isInteger(post.readingTime) || post.readingTime <= 0) warn(`Blog post "${post.slug}" has an invalid readingTime; use a positive whole number of minutes.`);
  const sourceUrls = new Set<string>();
  for (const source of post.sources ?? []) {
    if (!source.label.trim()) warn(`Blog post "${post.slug}" has a source without a label.`);
    if (sourceUrls.has(source.url)) warn(`Blog post "${post.slug}" repeats source URL "${source.url}".`);
    sourceUrls.add(source.url);
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:') warn(`Blog post "${post.slug}" has a non-HTTPS source URL: "${source.url}".`);
    } catch { warn(`Blog post "${post.slug}" has an invalid source URL: "${source.url}".`); }
  }
  const articleSections = extractArticleSections(post.content);
  if (articleSections.length > 0 && new Set(articleSections.map((section) => section.title.toLowerCase())).size !== articleSections.length) warn(`Blog post "${post.slug}" contains duplicate section headings.`);
}

if (errors.length > 0) {
  console.error(`Content integrity validation failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Content integrity validation passed: ${products.length} products, ${categories.length} categories, ${brands.length} brands, ${buyingGuides.length} buying guides, and ${blogPosts.length} blog posts. ${contentClusterSummaries.filter((cluster) => cluster.connected).length} category content clusters are connected; ${discoveryGraph.totals.reachable}/${discoveryGraph.totals.pages} modeled pages are reachable within the internal discovery graph. Canonical slugs, image URLs, effective Amazon destinations, and site-wide SEO quality were also checked.`);
}
