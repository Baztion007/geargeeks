import { describe, expect, test } from 'bun:test';
import { buildContentSyncFinding, buildContentSyncReport, contentFingerprint, getSafeContentSyncPatch } from './content-source-sync';

describe('content source reconciliation', () => {
  const source = { slug: 'travel-pack', title: 'Updated travel pack', excerpt: 'A researched summary', content: 'Current article text', tags: ['travel'], updatedAt: '2027-01-01' };
  test('detects source/database drift without mutating either record', () => {
    const database = { ...source, title: 'Old database title' };
    const finding = buildContentSyncFinding({ entity: 'article', slug: source.slug, source, database, sourceManaged: false });
    expect(finding.status).toBe('conflict');
    expect(finding.changedFields).toContain('title');
    expect(finding.protectedFromAutomaticOverwrite).toBe(true);
    expect(database.title).toBe('Old database title');
  });
  test('marks source-managed records as safe to refresh', () => {
    const finding = buildContentSyncFinding({ entity: 'article', slug: source.slug, source, database: { ...source, title: 'Old database title' }, sourceManaged: true });
    expect(finding.status).toBe('source-newer');
    expect(finding.protectedFromAutomaticOverwrite).toBe(false);
  });
  test('keeps admin-overridden fields out of a source patch', () => {
    const patch = getSafeContentSyncPatch(source, 'article', ['title', 'content']);
    expect(patch.title).toBeUndefined();
    expect(patch.content).toBeUndefined();
    expect(patch.excerpt).toBe('A researched summary');
  });
  test('reports missing rows and stable fingerprints', () => {
    expect(buildContentSyncFinding({ entity: 'article', slug: source.slug, source, database: null, sourceManaged: false }).status).toBe('source-only');
    expect(contentFingerprint(source, 'article')).toBe(contentFingerprint({ ...source }, 'article'));
  });
  test('reports database-only records that have no repository source', () => {
    const databaseOnlyProduct = { slug: 'legacy-usb-hub', title: 'Legacy USB Hub', image: '/usb-hub.jpg', excerpt: 'A product summary with enough useful details to pass a basic review.', summary: 'A product summary that has enough useful words for the catalogue.', fullReview: 'A researched product overview with a clear description of intended use and relevant product details that should be audited before publication.', brand: 'Example', brandSlug: 'example', categorySlug: 'electronics', features: { ports: 'Multiple USB ports' }, specifications: { ports: '7' } };
    const report = buildContentSyncReport({ products: [ { slug: 'source-product', title: 'Source product' } ], databaseProducts: [databaseOnlyProduct], articles: [], databaseArticles: [] });
    const finding = report.find(row => row.slug === 'legacy-usb-hub');
    expect(finding?.status).toBe('database-only');
    expect(finding?.contentOrigin).toBe('legacy');
    expect(finding?.protectedFromAutomaticOverwrite).toBe(true);
  });
  test('builds a deterministic report ordered by remediation status', () => {
    const report = buildContentSyncReport({ products: [], databaseProducts: [], articles: [source], databaseArticles: [{ ...source, title: 'Old title' }] });
    expect(report[0].status).toBe('conflict');
  });
});
