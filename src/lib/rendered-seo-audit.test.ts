import { describe, expect, test } from 'bun:test';
import { auditRenderedSeoPage, findUnreachableSitemapPaths } from './rendered-seo-audit';
const goodHtml = `<!doctype html><html><head><title>Travel guide | GearGeekz</title><meta name="description" content="A practical guide for choosing useful travel gear and comparing important details."><link rel="canonical" href="https://example.com/guides/travel"></head><body><main><h1>Travel guide</h1><a href="/products/power-bank">Power bank</a><script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"Travel guide"}</script></main></body></html>`;
describe('rendered SEO audit', () => {
  test('accepts a complete, self-canonical, indexable server-rendered page', () => {
    const result = auditRenderedSeoPage({ url: 'https://example.com/guides/travel', status: 200, contentType: 'text/html; charset=utf-8', html: goodHtml, expectedIndexable: true });
    expect(result.issues).toEqual([]);
    expect(result.internalLinks).toContain('/products/power-bank');
    expect(result.validStructuredData).toBe(1);
  });
  test('accepts the configured canonical origin while crawling a local preview URL', () => {
    const result = auditRenderedSeoPage({ url: 'http://127.0.0.1:8787/guides/travel', canonicalOrigin: 'https://example.com', status: 200, contentType: 'text/html', html: goodHtml, expectedIndexable: true });
    expect(result.issues).toEqual([]);
  });
  test('detects noindex, wrong canonical, missing metadata and multiple H1 elements', () => {
    const html = '<html><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://other.example/wrong"></head><body><h1>One</h1><h1>Two</h1></body></html>';
    const result = auditRenderedSeoPage({ url: 'https://example.com/page', status: 200, contentType: 'text/html', html, expectedIndexable: true });
    expect(result.issues.some((issue) => issue.includes('noindex'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('self-canonical'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('meta description'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('H1'))).toBe(true);
  });
  test('flags overlong titles, repeated site suffixes, and descriptions outside snippet limits', () => {
    const html = '<html><head><title>' + 'A'.repeat(61) + ' | GearGeekz | GearGeekz</title><meta name="description" content="Short description"></head><body><h1>One</h1></body></html>';
    const result = auditRenderedSeoPage({ url: 'https://example.com/page', status: 200, contentType: 'text/html', html });
    expect(result.issues.some((issue) => issue.includes('exceeds 60 characters'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('repeats the GearGeekz site suffix'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('shorter than 70 characters'))).toBe(true);
  });
  test('requires noindex on intentionally excluded catalogue pages', () => {
    const result = auditRenderedSeoPage({ url: 'https://example.com/products/thin', status: 200, contentType: 'text/html', html: goodHtml.replace('href="https://example.com/guides/travel"', 'href="https://example.com/products/thin"'), expectedIndexable: false });
    expect(result.issues).toContain('Page excluded by the indexability policy is missing noindex.');
  });
  test('detects sitemap pages unreachable through rendered internal links', () => {
    const graph = new Map([['/', ['/blog']], ['/blog', ['/blog/travel']], ['/blog/travel', []]]);
    expect(findUnreachableSitemapPaths('/', ['/blog', '/blog/travel', '/products/orphan'], graph)).toEqual(['/products/orphan']);
  });
  test('rejects non-HTML responses and invalid JSON-LD', () => {
    const result = auditRenderedSeoPage({ url: 'https://example.com/page', status: 503, contentType: 'application/json', html: '<script type="application/ld+json">{bad}</script>', expectedIndexable: true });
    expect(result.issues.some((issue) => issue.includes('HTTP 200'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('not served as HTML'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('invalid JSON'))).toBe(true);
  });
});
