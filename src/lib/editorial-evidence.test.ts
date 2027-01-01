import { describe, expect, test } from 'bun:test';
import type { BlogPost, BuyingGuide, Product } from '@/lib/types';
import { auditEditorialSources, buildEditorialEvidenceReport, getGuideEvidenceSources, normalizeEditorialSources } from './editorial-evidence';

describe('editorial evidence governance', () => {
  test('normalizes valid sources and rejects unsafe or duplicate references', () => {
    const valid = normalizeEditorialSources([{ label: 'Official documentation', url: 'https://example.com/specs', supports: 'Published specifications', accessedAt: '2026-12-31', sourceType: 'manufacturer' }]);
    expect(valid.valid).toBe(true);
    if (valid.valid) expect(valid.sources).toHaveLength(1);
    expect(normalizeEditorialSources([{ label: 'Unsafe', url: 'http://example.com' }]).valid).toBe(false);
    expect(normalizeEditorialSources([{ label: 'A', url: 'https://example.com/a' }, { label: 'A duplicate', url: 'https://example.com/a/' }]).valid).toBe(false);
    expect(normalizeEditorialSources([{ label: 'Bad date', url: 'https://example.com', accessedAt: '2026-02-30' }]).valid).toBe(false);
  });
  test('detects missing, stale, weakly classified and unsupported sources', () => {
    const findings = auditEditorialSources({
      entity: 'article', slug: 'example', generatedAt: '2027-01-01T00:00:00.000Z',
      body: 'We personally tested this product and confirmed its performance.',
      sources: [{ label: 'Old retailer page', url: 'https://example.com/product', supports: 'Listed dimensions', accessedAt: '2024-01-01', sourceType: 'retailer' }],
    });
    const codes = new Set(findings.map((item) => item.code));
    for (const code of ['limited-editorial-sources', 'stale-editorial-source', 'editorial-source-missing-primary', 'unsupported-editorial-testing-claim']) expect(codes.has(code)).toBe(true);
  });
  test('uses documented product references to support a guide source list', () => {
    const product = { slug: 'charger', researchSources: [{ label: 'Manufacturer specifications', url: 'https://example.com/charger', supports: 'Power output', accessedAt: '2026-12-31', sourceType: 'manufacturer' }] } as unknown as Product;
    const guide = { slug: 'charging-guide', recommendedProducts: ['charger'], sources: [] } as unknown as BuyingGuide;
    expect(getGuideEvidenceSources(guide, [product])).toHaveLength(1);
  });
  test('does not mistake explicit no-testing disclaimers for unsupported testing claims', () => {
    const findings = auditEditorialSources({ entity: 'guide', slug: 'research-guide', body: 'This guide is not a report of hands-on testing and does not represent personal use or testing by GearGeekz.', sources: [] });
    expect(findings.some((item) => item.code === 'unsupported-editorial-testing-claim')).toBe(false);
  });
  test('builds an evidence coverage report across product, guide and article content', () => {
    const product = { slug: 'product', title: 'Example product', rating: 0, researchSources: [{ label: 'Manufacturer', url: 'https://example.com', supports: 'Specifications', accessedAt: '2026-12-31', sourceType: 'manufacturer' }] } as unknown as Product;
    const guide = { slug: 'guide', introduction: 'A guide.', faq: [], decisionGuide: [], recommendedProducts: [], sources: [] } as unknown as BuyingGuide;
    const post = { slug: 'article', content: 'A helpful article.', sources: [] } as unknown as BlogPost;
    const report = buildEditorialEvidenceReport({ products: [product], guides: [guide], posts: [post], generatedAt: '2027-01-01T00:00:00.000Z' });
    expect(report.totals.pages).toBe(3);
    expect(report.totals.missingSources).toBe(2);
    expect(report.totals.sourcedPages).toBe(1);
    expect(report.totals.missingModelIdentifiers).toBe(1);
    expect(report.byCode['missing-editorial-sources']).toBe(2);
  });
});
