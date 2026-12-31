import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { requireAdminSession } from '@/lib/require-admin-session';
import {
  buildCatalogueQualityReport,
  type CatalogueBrandRecord,
  type CatalogueCategoryRecord,
  type CatalogueProductRecord,
} from '@/lib/catalogue-quality';

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function asString(value: unknown): string { return typeof value === 'string' ? value : ''; }
function asOptionalNumber(value: unknown): number | undefined { return typeof value === 'number' && Number.isFinite(value) ? value : undefined; }
function asStringArray(value: unknown): string[] {
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch { return []; }
  }
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
function asStringRecord(value: unknown): Record<string, string> {
  let parsed = value;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { return {}; }
  }
  const record = asRecord(parsed);
  return Object.fromEntries(Object.entries(record).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
}
function asResearchSources(value: unknown): CatalogueProductRecord['researchSources'] {
  let parsed = value;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed || '[]'); } catch { return []; } }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    label: asString(item.label), url: asString(item.url), supports: asString(item.supports), accessedAt: asString(item.accessedAt),
    sourceType: asString(item.sourceType) as 'manufacturer' | 'support' | 'independent' | 'retailer' | undefined,
  }));
}
function asNumberRecord(value: unknown): Record<string, number> | undefined {
  const record = asRecord(value);
  const entries = Object.entries(record).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]));
  return entries.length ? Object.fromEntries(entries) : undefined;
}
function toProductRecord(value: unknown): CatalogueProductRecord {
  const row = asRecord(value);
  return {
    id: asString(row.id) || undefined, slug: asString(row.slug), title: asString(row.title), categorySlug: asString(row.categorySlug),
    brandSlug: asString(row.brandSlug), merchant: asString(row.merchant),
    excerpt: asString(row.excerpt), summary: asString(row.summary), fullReview: asString(row.fullReview),
    whoIsItFor: asString(row.whoIsItFor), whoShouldSkip: asString(row.whoShouldSkip),
    features: asStringRecord(row.features), specifications: asStringRecord(row.specifications), pros: asStringArray(row.pros),
    cons: asStringArray(row.cons), tags: asStringArray(row.tags),
    asin: asString(row.asin) || undefined, affiliateUrl: asString(row.affiliateUrl) || undefined,
    priceUrl: asString(row.priceUrl) || undefined, rating: asOptionalNumber(row.rating),
    ratingBreakdown: asNumberRecord(row.ratingBreakdown), image: asString(row.image) || undefined,
    gallery: asStringArray(row.gallery), relatedProducts: asStringArray(row.relatedProducts),
    modelIdentifier: asString(row.modelIdentifier), researchSources: asResearchSources(row.researchSources), ratingMethod: asString(row.ratingMethod),
  };
}
function toCategoryRecord(value: unknown): CatalogueCategoryRecord {
  const row = asRecord(value);
  return { slug: asString(row.slug), name: asString(row.name), productCount: asOptionalNumber(row.productCount), image: asString(row.image) || undefined };
}
function toBrandRecord(value: unknown): CatalogueBrandRecord {
  const row = asRecord(value);
  return { slug: asString(row.slug), name: asString(row.name), categories: asStringArray(row.categories), productCount: asOptionalNumber(row.productCount), logo: asString(row.logo) || undefined };
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    const [productRows, categoryRows, brandRows] = await Promise.all([
      db.product.findMany(), db.categoryDB.findMany(), db.brandDB.findMany(),
    ]);
    const productRecords = (productRows.length ? productRows : staticProducts).map(toProductRecord);
    const categoryRecords = (categoryRows.length ? categoryRows : staticCategories).map(toCategoryRecord);
    const brandRecords = (brandRows.length ? brandRows : staticBrands).map(toBrandRecord);
    const report = buildCatalogueQualityReport({ products: productRecords, categories: categoryRecords, brands: brandRecords });
    return NextResponse.json(report, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch {
    return NextResponse.json({ error: 'Catalogue health report is temporarily unavailable.' }, {
      status: 503, headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  }
}
