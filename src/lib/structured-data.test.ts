import { createArticleStructuredData, createBreadcrumbStructuredData, serializeJsonLd } from './structured-data';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const breadcrumbs = createBreadcrumbStructuredData([
  { name: 'Home', item: 'https://geargeekz.ridgepix.workers.dev' },
  { name: 'Blog', item: 'https://geargeekz.ridgepix.workers.dev/blog' },
  { name: 'Example', item: 'https://geargeekz.ridgepix.workers.dev/blog/example' },
]);
assert(breadcrumbs.itemListElement.length === 3, 'Breadcrumbs should preserve all levels');
assert(breadcrumbs.itemListElement[2].position === 3, 'Breadcrumb positions should be sequential');

const article = createArticleStructuredData({
  headline: 'Example guide',
  description: 'A practical example.',
  url: 'https://geargeekz.ridgepix.workers.dev/blog/example',
  datePublished: '2026-02-01',
  dateModified: '2026-02-02',
});
assert(article['@type'] === 'Article', 'Article schema type should be Article');
assert(!('author' in article), 'Do not add unverified author claims');
assert(!('image' in article), 'Omit unavailable images');
const safe = serializeJsonLd({ headline: '</script><script>alert(1)</script>' });
assert(!safe.includes('</script>'), 'JSON-LD serialization must escape script-closing input');
