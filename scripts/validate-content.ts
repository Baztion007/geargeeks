import { blogPosts } from '../src/data/blog-posts';
import { extractArticleSections } from '../src/lib/editorial-utils';
import { brands } from '../src/data/brands';
import { buyingGuides } from '../src/data/buying-guides';
import { categories } from '../src/data/categories';
import { products } from '../src/data/products';

type SlugRecord = { slug: string; title?: string; name?: string };

const errors: string[] = [];
const warn = (message: string) => errors.push(message);

function checkUniqueSlugs(label: string, records: SlugRecord[]) {
  const seen = new Set<string>();
  for (const record of records) {
    const displayName = record.title ?? record.name ?? 'unknown';
    if (!record.slug?.trim()) warn(`${label}: "${displayName}" has an empty slug.`);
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
  if (!valid) {
    warn(`${label} "${slug}" has an invalid YYYY-MM-DD date: "${value}".`);
  }
}

checkUniqueSlugs('Products', products);
checkUniqueSlugs('Categories', categories);
checkUniqueSlugs('Brands', brands);
checkUniqueSlugs('Buying guides', buyingGuides);
checkUniqueSlugs('Blog posts', blogPosts);

checkRequired('Product', products as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'summary', 'image']);
checkRequired('Category', categories as unknown as Array<Record<string, unknown>>, ['name', 'description', 'image']);
checkRequired('Brand', brands as unknown as Array<Record<string, unknown>>, ['name', 'description', 'logo']);
checkRequired('Buying guide', buyingGuides as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'introduction', 'image']);
checkRequired('Blog post', blogPosts as unknown as Array<Record<string, unknown>>, ['title', 'excerpt', 'content', 'image']);

const categorySlugs = new Set(categories.map((item) => item.slug));
const productSlugs = new Set(products.map((item) => item.slug));
const categoryNames = new Set(categories.map((item) => item.name.toLowerCase()));

for (const product of products) {
  if (!categorySlugs.has(product.categorySlug)) warn(`Product "${product.slug}" references missing category "${product.categorySlug}".`);
  for (const relatedSlug of product.relatedProducts) {
    if (!productSlugs.has(relatedSlug)) warn(`Product "${product.slug}" links to missing related product "${relatedSlug}".`);
  }
  checkDate('Product', product.slug, product.updatedAt);
  checkDate('Product', product.slug, product.publishedAt);
}

for (const brand of brands) {
  for (const categorySlug of brand.categories) {
    if (!categorySlugs.has(categorySlug)) warn(`Brand "${brand.slug}" references missing category "${categorySlug}".`);
  }
}

for (const guide of buyingGuides) {
  if (new Set(guide.recommendedProducts).size !== guide.recommendedProducts.length) {
    warn(`Guide "${guide.slug}" contains duplicate recommended product links.`);
  }
  if (!categorySlugs.has(guide.categorySlug)) warn(`Guide "${guide.slug}" references missing category "${guide.categorySlug}".`);
  for (const productSlug of guide.recommendedProducts) {
    if (!productSlugs.has(productSlug)) warn(`Guide "${guide.slug}" references missing product "${productSlug}".`);
  }
  checkDate('Buying guide', guide.slug, guide.updatedAt);
}

for (const post of blogPosts) {
  if (!categoryNames.has(post.category.toLowerCase())) {
    warn(`Blog post "${post.slug}" uses category "${post.category}" without a matching category hub.`);
  }
  if (new Set(post.tags.map((tag) => tag.toLowerCase())).size !== post.tags.length) {
    warn(`Blog post "${post.slug}" contains duplicate tags (case-insensitive).`);
  }
  if (Date.parse(post.updatedAt) < Date.parse(post.publishedAt)) {
    warn(`Blog post "${post.slug}" has updatedAt earlier than publishedAt.`);
  }
  checkDate('Blog post', post.slug, post.publishedAt);
  checkDate('Blog post', post.slug, post.updatedAt);
  if (!Number.isInteger(post.readingTime) || post.readingTime <= 0) {
    warn(`Blog post "${post.slug}" has an invalid readingTime; use a positive whole number of minutes.`);
  }
  const sourceUrls = new Set<string>();
  for (const source of post.sources ?? []) {
    if (!source.label.trim()) warn(`Blog post "${post.slug}" has a source without a label.`);
    if (sourceUrls.has(source.url)) warn(`Blog post "${post.slug}" repeats source URL "${source.url}".`);
    sourceUrls.add(source.url);
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:') warn(`Blog post "${post.slug}" has a non-HTTPS source URL: "${source.url}".`);
    } catch {
      warn(`Blog post "${post.slug}" has an invalid source URL: "${source.url}".`);
    }
  }
  const articleSections = extractArticleSections(post.content);
  if (articleSections.length > 0 && new Set(articleSections.map((section) => section.title.toLowerCase())).size !== articleSections.length) {
    warn(`Blog post "${post.slug}" contains duplicate section headings.`);
  }
}

if (errors.length > 0) {
  console.error(`Content integrity validation failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Content integrity validation passed: ${products.length} products, ${categories.length} categories, ${brands.length} brands, ${buyingGuides.length} buying guides, and ${blogPosts.length} blog posts.`,
  );
}
