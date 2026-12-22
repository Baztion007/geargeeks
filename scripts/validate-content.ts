import { authors } from '../src/data/authors';
import { blogPosts } from '../src/data/blog-posts';
import { brands } from '../src/data/brands';
import { buyingGuides } from '../src/data/buying-guides';
import { categories } from '../src/data/categories';
import { products } from '../src/data/products';

type ContentRecord = { slug: string; title: string };

const errors: string[] = [];
const warn = (message: string) => errors.push(message);

function checkUniqueSlugs(label: string, records: ContentRecord[]) {
  const seen = new Set<string>();
  for (const record of records) {
    if (!record.slug?.trim()) warn(`${label}: "${record.title}" has an empty slug.`);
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
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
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
const brandSlugs = new Set(brands.map((item) => item.slug));
const productSlugs = new Set(products.map((item) => item.slug));
const authorSlugs = new Set(authors.map((item) => item.slug));

for (const product of products) {
  if (!categorySlugs.has(product.categorySlug)) warn(`Product "${product.slug}" references missing category "${product.categorySlug}".`);
  if (!brandSlugs.has(product.brandSlug)) warn(`Product "${product.slug}" references missing brand "${product.brandSlug}".`);
  if (!authorSlugs.has(product.authorSlug)) warn(`Product "${product.slug}" references missing author "${product.authorSlug}".`);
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
  if (!categorySlugs.has(guide.categorySlug)) warn(`Guide "${guide.slug}" references missing category "${guide.categorySlug}".`);
  if (!authorSlugs.has(guide.authorSlug)) warn(`Guide "${guide.slug}" references missing author "${guide.authorSlug}".`);
  for (const productSlug of guide.recommendedProducts) {
    if (!productSlugs.has(productSlug)) warn(`Guide "${guide.slug}" references missing product "${productSlug}".`);
  }
  checkDate('Buying guide', guide.slug, guide.updatedAt);
}

for (const post of blogPosts) {
  if (!authorSlugs.has(post.authorSlug)) warn(`Blog post "${post.slug}" references missing author "${post.authorSlug}".`);
  if (Date.parse(post.updatedAt) < Date.parse(post.publishedAt)) {
    warn(`Blog post "${post.slug}" has updatedAt earlier than publishedAt.`);
  }
  checkDate('Blog post', post.slug, post.publishedAt);
  checkDate('Blog post', post.slug, post.updatedAt);
  for (const source of post.sources ?? []) {
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:') warn(`Blog post "${post.slug}" has a non-HTTPS source URL: "${source.url}".`);
    } catch {
      warn(`Blog post "${post.slug}" has an invalid source URL: "${source.url}".`);
    }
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
