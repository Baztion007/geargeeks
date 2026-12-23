import { buildRssFeed, escapeXml } from './rss-feed';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(escapeXml(`A & B < "C" > 'D'`) === 'A &amp; B &lt; &quot;C&quot; &gt; &apos;D&apos;', 'XML text must escape reserved characters');

const xml = buildRssFeed([
  { slug: 'sample-guide', title: 'A & B Buying Guide', excerpt: 'Compare <options> safely.', publishedAt: '2026-12-22', category: 'Travel Gear' },
  { slug: 'invalid-date', title: 'Second Article', excerpt: 'A short description.', publishedAt: 'not-a-date' },
]);

assert(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'Feed should declare UTF-8 XML');
assert(xml.includes('<rss version="2.0">'), 'Feed should use RSS 2.0');
assert(xml.includes('A &amp; B Buying Guide'), 'Titles should be XML escaped');
assert(xml.includes('Compare &lt;options&gt; safely.'), 'Descriptions should be XML escaped');
assert(xml.includes('/blog/sample-guide'), 'Items should use canonical article URLs');
assert(xml.includes('<category>Travel Gear</category>'), 'Available categories should be included');
assert(!xml.includes('Invalid Date'), 'Invalid publication dates should be omitted');
assert(xml.includes('</channel></rss>'), 'Feed should close its document elements');
console.log('RSS feed tests passed.');
