import { blogPosts } from '../src/data/blog-posts';
import { brands } from '../src/data/brands';
import { buyingGuides } from '../src/data/buying-guides';
import { campaignPages } from '../src/data/campaign-pages';
import { categories } from '../src/data/categories';
import { products } from '../src/data/products';
import { buildCatalogueBrands } from '../src/lib/catalog-pages';
import { getSearchIndexableBlogPosts, getSearchIndexableBrands, getSearchIndexableCategories, getSearchIndexableGuides, getSearchIndexableProducts } from '../src/lib/search-indexability';
import { SITE_URL } from '../src/lib/site-config';
import { auditRenderedSeoPage, findUnreachableSitemapPaths } from '../src/lib/rendered-seo-audit';
import { getCampaignIndexabilityReasons } from '../src/lib/campaign-indexability';

const baseUrl = (process.env.RENDERED_SEO_BASE_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const origin = new URL(baseUrl).origin;
const canonicalOrigin = new URL(SITE_URL).origin;
const pathOf = (value: string) => {
  const url = new URL(value, canonicalOrigin);
  if (url.origin !== canonicalOrigin || url.search || url.hash) throw new Error('Unsafe or off-origin URL: ' + value);
  return url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, '');
};
const expected = new Map<string, boolean>();
const add = (path: string, indexable: boolean) => expected.set(pathOf(path), indexable);
for (const path of ['/', '/blog', '/products', '/guides', '/campaigns', '/categories', '/brands', '/site-map']) add(path, true);
const eligibleProducts = getSearchIndexableProducts(products);
const eligibleProductSlugs = new Set(eligibleProducts.map((product) => product.slug));
for (const item of products) add('/products/' + item.slug, eligibleProductSlugs.has(item.slug));
for (const item of categories) add('/categories/' + item.slug, getSearchIndexableCategories([item], products).length > 0);
const catalogueBrands = buildCatalogueBrands(brands, products);
for (const item of catalogueBrands) add('/brands/' + item.slug, getSearchIndexableBrands([item], eligibleProducts).length > 0);
for (const item of buyingGuides) add('/guides/' + item.slug, getSearchIndexableGuides([item], eligibleProducts).length > 0);
for (const item of blogPosts) add('/blog/' + item.slug, getSearchIndexableBlogPosts([item]).length > 0);
for (const item of campaignPages) add('/campaigns/' + item.slug, getCampaignIndexabilityReasons(item, blogPosts, buyingGuides, categories).length === 0);

async function fetchPage(path: string, sitemapPathSet: Set<string>) {
  const url = new URL(path, origin).toString();
  const response = await fetch(url, { headers: { 'User-Agent': 'GearGeekz-Rendered-SEO-Audit/1.0' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  const html = await response.text();
  const result = auditRenderedSeoPage({ url, status: response.status, contentType: response.headers.get('content-type') ?? '', xRobotsTag: response.headers.get('x-robots-tag') ?? '', html, expectedIndexable: expected.has(path) ? expected.get(path) : sitemapPathSet.has(path), canonicalOrigin });
  if (response.url && new URL(response.url).origin !== origin) result.issues.push('Request redirected off the configured site origin.');
  return { path, result };
}
async function main() {
  const sitemapResponse = await fetch(new URL('/sitemap.xml', origin), { signal: AbortSignal.timeout(20000) });
  if (!sitemapResponse.ok) throw new Error('Sitemap returned HTTP ' + sitemapResponse.status + '.');
  const sitemapXml = await sitemapResponse.text();
  const sitemapPaths = [...sitemapXml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((match) => pathOf(match[1].trim().replace(/&amp;/g, '&')));
  if (!sitemapPaths.length) throw new Error('Sitemap contains no URL entries.');
  if (new Set(sitemapPaths).size !== sitemapPaths.length) throw new Error('Sitemap contains duplicate canonical paths.');
  const missingExpected = [...expected.entries()].filter(([path, indexable]) => indexable && !sitemapPaths.includes(path)).map(([path]) => path);
  const wronglyPublished = [...expected.entries()].filter(([path, indexable]) => !indexable && sitemapPaths.includes(path)).map(([path]) => path);
  const sitemapPathSet = new Set(sitemapPaths);
  const paths = [...new Set([...expected.keys(), ...sitemapPaths])];
  const results: Awaited<ReturnType<typeof fetchPage>>[] = [];
  const failures: string[] = [];
  const recordResult = (item: Awaited<ReturnType<typeof fetchPage>> | { path: string; result: null; error: string }) => {
    if (item.result) {
      results.push(item as Awaited<ReturnType<typeof fetchPage>>);
      for (const issue of item.result.issues) failures.push(item.path + ': ' + issue);
    } else failures.push(item.path + ': ' + (item as { error: string }).error);
  };

  // Warm the Worker before parallel crawling. The first request can trigger
  // additive database seeding; serial warm-up avoids concurrent SQLite writes
  // that otherwise make several cold routes time out in local CI.
  try { recordResult(await fetchPage('/', sitemapPathSet)); }
  catch (error) { failures.push('/: ' + String(error)); }

  // Keep the remaining crawl serial: the test Worker uses a shared SQLite
  // database and is not representative of a production multi-region runtime.
  for (const path of paths.filter((entry) => entry !== '/')) {
    try { recordResult(await fetchPage(path, sitemapPathSet)); }
    catch (error) { failures.push(path + ': ' + String(error)); }
  }
  const titleOwners = new Map<string, string>();
  for (const { path, result } of results) {
    if (result.noindex) continue;
    const key = result.title.toLowerCase();
    if (key && titleOwners.has(key)) failures.push(path + ': title duplicates ' + titleOwners.get(key) + '.');
    else if (key) titleOwners.set(key, path);
  }
  const linksByPath = new Map(results.map(({ path, result }) => [path, result.internalLinks]));
  const unreachable = findUnreachableSitemapPaths('/', sitemapPaths, linksByPath);
  for (const path of unreachable) failures.push(path + ': sitemap URL is not reachable from the homepage through rendered internal links.');
  for (const path of missingExpected) failures.push(path + ': eligible static page is missing from sitemap.xml.');
  for (const path of wronglyPublished) failures.push(path + ': intentionally excluded static page is present in sitemap.xml.');
  console.log('Rendered SEO crawl audit');
  console.log('HTML routes checked: ' + results.length + ' · Sitemap URLs: ' + sitemapPaths.length);
  console.log('Indexable static routes: ' + [...expected.values()].filter(Boolean).length + ' · Excluded static routes: ' + [...expected.values()].filter((value) => !value).length);
  console.log('Rendered sitemap pages unreachable from homepage: ' + unreachable.length);
  if (failures.length) {
    console.error('Rendered SEO audit failed with ' + failures.length + ' issue(s):');
    for (const failure of failures) console.error('- ' + failure);
    process.exitCode = 1;
  } else console.log('Rendered canonical, robots, metadata, H1, structured data, sitemap coverage and internal reachability checks passed.');
}
main().catch((error) => { console.error('Rendered SEO audit could not complete:', error); process.exitCode = 1; });
