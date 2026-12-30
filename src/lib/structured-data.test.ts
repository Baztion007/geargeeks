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
  image: '/images/example.jpg',
  datePublished: '2026-02-01',
  dateModified: '2026-02-02',
});
assert(article['@type'] === 'Article', 'Article schema type should be Article');
assert((article.author as { '@type': string })['@type'] === 'Organization', 'Use the real publisher organization rather than inventing a named reviewer.');
assert((article.publisher as { name: string }).name === 'GearGeekz', 'Article publisher should be GearGeekz.');
assert((article.image as string[])[0] === 'https://geargeekz.ridgepix.workers.dev/images/example.jpg', 'Article images should be absolute URLs.');
assert(article.datePublished === '2026-02-01', 'Published date should be included when supplied.');
assert(article.dateModified === '2026-02-02', 'Modified date should be included when supplied.');
assert((article.mainEntityOfPage as { '@id': string })['@id'] === 'https://geargeekz.ridgepix.workers.dev/blog/example', 'Article canonical page should be explicit.');
const noImage = createArticleStructuredData({ headline: 'No image', description: 'Text only', url: 'https://geargeekz.ridgepix.workers.dev/blog/no-image' });
assert(!('image' in noImage), 'Omit unavailable images.');
assert(!('datePublished' in noImage), 'Omit unavailable publication dates.');
const safe = serializeJsonLd({ headline: '</script><script>alert(1)</script>' });
assert(!safe.includes('</script>'), 'JSON-LD serialization must escape script-closing input.');
