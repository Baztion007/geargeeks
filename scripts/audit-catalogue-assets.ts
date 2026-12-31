import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { blogPosts } from '../src/data/blog-posts';
import { brands } from '../src/data/brands';
import { buyingGuides } from '../src/data/buying-guides';
import { categories } from '../src/data/categories';
import { products } from '../src/data/products';

type AssetRecord = { entity: string; slug: string; field: string; value: string };
const assets: AssetRecord[] = [];
for (const item of products) {
  assets.push({ entity: 'product', slug: item.slug, field: 'image', value: item.image });
  item.gallery.forEach((value, index) => assets.push({ entity: 'product', slug: item.slug, field: 'gallery[' + index + ']', value }));
}
for (const item of categories) assets.push({ entity: 'category', slug: item.slug, field: 'image', value: item.image });
for (const item of brands) assets.push({ entity: 'brand', slug: item.slug, field: 'logo', value: item.logo });
for (const item of buyingGuides) assets.push({ entity: 'buying-guide', slug: item.slug, field: 'image', value: item.image });
for (const item of blogPosts) assets.push({ entity: 'blog-post', slug: item.slug, field: 'image', value: item.image });

const errors: string[] = [];
const warnings: string[] = [];
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');
const publicRoot = resolve(process.cwd(), 'public');
for (const asset of assets) {
  const value = asset.value?.trim() || '';
  const label = asset.entity + ' "' + asset.slug + '" ' + asset.field;
  if (!value) {
    errors.push(label + ' is empty.');
    continue;
  }
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\') || /[?#\u0000-\u001f]/.test(value) || value.split('/').includes('..')) {
      errors.push(label + ' contains an unsafe local asset path: ' + value);
      continue;
    }
    const relative = basePath && value.startsWith(basePath + '/') ? value.slice(basePath.length + 1) : value.slice(1);
    const target = resolve(publicRoot, relative);
    if (target !== publicRoot && !target.startsWith(publicRoot + sep)) {
      errors.push(label + ' resolves outside the public directory.');
      continue;
    }
    if (!existsSync(target)) warnings.push(label + ' references a missing public file: ' + value);
    continue;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') errors.push(label + ' must use HTTPS for remote media.');
    else warnings.push(label + ' uses remote media; network availability and image content are not checked by this local audit.');
  } catch {
    errors.push(label + ' is not a valid local path or HTTPS URL: ' + value);
  }
}

console.log('Catalogue media audit: ' + assets.length + ' references checked.');
console.log('Errors: ' + errors.length + ' · Missing local files / remote checks pending: ' + warnings.length);
for (const issue of errors) console.error('ERROR: ' + issue);
for (const issue of warnings) console.warn('WARNING: ' + issue);
if (errors.length) process.exitCode = 1;
