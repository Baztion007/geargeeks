import { NextRequest, NextResponse } from 'next/server';
import { db, testConnection } from '@/lib/db';
import { getPublicApiCacheHeaders, withPublicApiCache } from '@/lib/public-api-cache';
import { ensureSeeded } from '@/lib/auto-seed';
import { requireAdminSession } from '@/lib/require-admin-session';
import { enrichKnownProduct } from '@/lib/product-enrichments';
import type { Product } from '@/lib/types';
import { parsePaginationParams } from '@/lib/api-pagination';
import { auditProductResearch, type ProductResearchSource } from '@/lib/product-research-evidence';
import { readBoundedJson } from '@/lib/api-request-guard';
import { isMissingOrderByColumnError } from '@/lib/database-error-policy';

// JSON string fields that need parsing when reading from DB
const JSON_ARRAY_FIELDS = ['gallery', 'pros', 'cons', 'tags', 'bestFor', 'relatedProducts', 'researchSources'] as const;
const JSON_OBJECT_FIELDS = ['features', 'ratingBreakdown', 'specifications'] as const;

function parseProduct(raw: Record<string, unknown>) {
  const parsed = { ...raw };

  for (const field of JSON_ARRAY_FIELDS) {
    const val = parsed[field];
    if (Array.isArray(val)) continue;
    if (typeof val === 'string') {
      try {
        parsed[field] = JSON.parse(val || '[]');
      } catch {
        parsed[field] = [];
      }
    } else {
      parsed[field] = [];
    }
  }

  for (const field of JSON_OBJECT_FIELDS) {
    const val = parsed[field];
    if (val && typeof val === 'object' && !Array.isArray(val)) continue;
    if (typeof val === 'string') {
      try {
        parsed[field] = JSON.parse(val || '{}');
      } catch {
        parsed[field] = {};
      }
    } else {
      parsed[field] = {};
    }
  }

  return parsed;
}

function researchIntegrityError(record: Record<string, unknown>): string | null {
  const rawSources = record.researchSources;
  if (rawSources !== undefined && (!Array.isArray(rawSources) || rawSources.some((source) =>
    !source || typeof source !== 'object' || Array.isArray(source) ||
    typeof (source as Record<string, unknown>).label !== 'string' ||
    typeof (source as Record<string, unknown>).url !== 'string' ||
    ((source as Record<string, unknown>).supports !== undefined && typeof (source as Record<string, unknown>).supports !== 'string') ||
    ((source as Record<string, unknown>).accessedAt !== undefined && typeof (source as Record<string, unknown>).accessedAt !== 'string') ||
    ((source as Record<string, unknown>).sourceType !== undefined && !['manufacturer', 'support', 'independent', 'retailer'].includes(String((source as Record<string, unknown>).sourceType)))
  ))) return 'Research sources must be an array of labelled HTTPS source records.';
  const findings = auditProductResearch({
    slug: String(record.slug ?? ''),
    title: String(record.title ?? ''),
    excerpt: String(record.excerpt ?? ''),
    summary: String(record.summary ?? ''),
    fullReview: String(record.fullReview ?? ''),
    researchSources: Array.isArray(rawSources) ? rawSources as ProductResearchSource[] : [],
    modelIdentifier: String(record.modelIdentifier ?? ''),
    rating: Number(record.rating ?? 0),
    ratingMethod: String(record.ratingMethod ?? ''),
  });
  return findings.find((finding) => finding.severity === 'error')?.message ?? null;
}

function stringifyProduct(data: Record<string, unknown>) {
  const result = { ...data };

  for (const field of JSON_ARRAY_FIELDS) {
    const val = result[field];
    if (Array.isArray(val)) {
      result[field] = JSON.stringify(val);
    } else if (typeof val === 'string') {
      // already a string, keep it
    } else {
      result[field] = '[]';
    }
  }

  for (const field of JSON_OBJECT_FIELDS) {
    const val = result[field];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      result[field] = JSON.stringify(val);
    } else if (typeof val === 'string') {
      // already a string, keep it
    } else {
      result[field] = '{}';
    }
  }

  return result;
}

// GET /api/products — List all products (with optional filters)
// Query params: ?category=travel-gear&brand=anker&search=query&limit=20&offset=0
export async function GET(req: NextRequest) {
  return withPublicApiCache(req, async () => {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category')?.trim().slice(0, 80) || null;
    const brand = searchParams.get('brand')?.trim().slice(0, 80) || null;
    const search = searchParams.get('search')?.trim().slice(0, 120) || null;
    const { limit, offset } = parsePaginationParams(searchParams);

    const where: Record<string, unknown> = {};

    if (category) {
      where.categorySlug = category;
    }
    if (brand) {
      where.brandSlug = brand;
    }
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { excerpt: { contains: search } },
        { tags: { contains: search } },
        { brand: { contains: search } },
        { category: { contains: search } },
      ];
    }

    let products;
    let total;
    try {
      [products, total] = await Promise.all([
        db.product.findMany({ where, orderBy: { publishedAt: 'desc' }, take: limit, skip: offset }),
        db.product.count({ where }),
      ]);
    } catch (dbError) {
      // Fallback: ORDER BY publishedAt may fail if column doesn't exist yet (migration pending)
      if (!isMissingOrderByColumnError(dbError)) throw dbError;
      console.warn('Products sort-column schema drift detected; retrying without orderBy:', dbError instanceof Error ? dbError.message : String(dbError));
      try {
        products = await db.product.findMany({ where, take: limit, skip: offset });
        total = await db.product.count({ where });
      } catch (fallbackError) {
        // Both queries failed — this is a real database connection issue
        const errMsg = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
        console.error('Products query failed completely:', errMsg);

        // Test connection to give better diagnostics
        const connTest = await testConnection();

        const isAuthError = !connTest.ok && (connTest.error?.includes('401') || connTest.error?.includes('403') || connTest.error?.includes('Unauthorized'));

        return NextResponse.json({
          products: [],
          total: 0,
          error: 'Database query failed',
          connectionFailed: !connTest.ok,
          errorType: isAuthError ? 'auth' : !connTest.ok ? 'network' : 'query',
          }, { status: 503, headers: { 'Cache-Control': 'no-store, max-age=0' } });
      }
    }

    // Products are already parsed by db.ts parseProductRow, but do an extra pass
    // for safety in case any fields weren't parsed
    const parsed = products.map((p) => enrichKnownProduct(parseProduct(p as Record<string, unknown>) as unknown as Product));

    return NextResponse.json({ products: parsed, total, limit, offset, hasMore: offset + parsed.length < total }, { headers: getPublicApiCacheHeaders(req.headers.get('cookie')) });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('Error fetching products:', errMsg);

    // Test connection for better error message
    const connTest = await testConnection();

    const isAuthError = !connTest.ok && (connTest.error?.includes('401') || connTest.error?.includes('403') || connTest.error?.includes('Unauthorized'));

    return NextResponse.json({
      error: 'Failed to fetch products',
      connectionFailed: !connTest.ok,
      errorType: isAuthError ? 'auth' : !connTest.ok ? 'network' : 'unknown',
      }, { status: 500, headers: { 'Cache-Control': 'no-store, max-age=0' } });
  }
  });
}

// POST /api/products — Create a new product
export async function POST(req: NextRequest) {
  const unauthorized = await requireAdminSession(req);
  if (unauthorized) return unauthorized;

  try {
    await ensureSeeded();
    const parsed = await readBoundedJson(req, 512 * 1024);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const researchError = researchIntegrityError(body as Record<string, unknown>);
    if (researchError) return NextResponse.json({ error: researchError }, { status: 400 });

    // Validate required fields
    const requiredFields = ['slug', 'title', 'image', 'excerpt', 'category', 'categorySlug', 'brand', 'brandSlug'];
    const missing = requiredFields.filter((f) => !body[f]);
    if (missing.length > 0) {
      return NextResponse.json({ error: `Missing required fields: ${missing.join(', ')}` }, { status: 400 });
    }

    if (typeof body.slug !== 'string' || typeof body.modelIdentifier !== 'undefined' && typeof body.modelIdentifier !== 'string') {
      return NextResponse.json({ error: 'Product slug and model identifier must be text.' }, { status: 400 });
    }

    // Check if slug already exists
    const existing = await db.product.findUnique({ where: { slug: body.slug } });
    if (existing) {
      return NextResponse.json({ error: 'Product with this slug already exists' }, { status: 409 });
    }

    const stringified = stringifyProduct(body);

    const product = await db.product.create({
      data: {
        slug: String(stringified.slug ?? ''),
        title: String(stringified.title ?? ''),
        image: String(stringified.image ?? ''),
        gallery: String(stringified.gallery || '[]'),
        excerpt: String(stringified.excerpt ?? ''),
        category: String(stringified.category ?? ''),
        categorySlug: String(stringified.categorySlug ?? ''),
        subcategory: String(stringified.subcategory ?? ''),
        brand: String(stringified.brand ?? ''),
        brandSlug: String(stringified.brandSlug ?? ''),
        features: String(stringified.features || '{}'),
        pros: String(stringified.pros || '[]'),
        cons: String(stringified.cons || '[]'),
        rating: Number(stringified.rating) || 0,
        ratingBreakdown: String(stringified.ratingBreakdown || '{}'),
        asin: String(stringified.asin ?? ''),
        merchant: String(stringified.merchant ?? 'amazon'),
        affiliateUrl: String(stringified.affiliateUrl ?? ''),
        priceUrl: String(stringified.priceUrl ?? ''),
        tags: String(stringified.tags || '[]'),
        authorSlug: String(stringified.authorSlug ?? 'alex-rivera'),
        reviewStatus: String(stringified.reviewStatus ?? 'new'),
        bestFor: String(stringified.bestFor || '[]'),
        summary: String(stringified.summary ?? ''),
        fullReview: String(stringified.fullReview ?? ''),
        whoIsItFor: String(stringified.whoIsItFor ?? ''),
        whoShouldSkip: String(stringified.whoShouldSkip ?? ''),
        specifications: String(stringified.specifications || '{}'),
        relatedProducts: String(stringified.relatedProducts || '[]'),
        modelIdentifier: String(body.modelIdentifier ?? ''),
        researchSources: String(stringified.researchSources || '[]'),
        ratingMethod: String(stringified.ratingMethod ?? ''),
        publishedAt: typeof body.publishedAt === 'string' ? new Date(body.publishedAt).toISOString() : undefined,
        contentOrigin: 'admin',
      },
    });

    return NextResponse.json(parseProduct(product as Record<string, unknown>), { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}

// PATCH /api/products — Update a product
// Body: { slug: string, ...updates }
export async function PATCH(req: NextRequest) {
  const unauthorized = await requireAdminSession(req);
  if (unauthorized) return unauthorized;

  try {
    await ensureSeeded();
    const parsed = await readBoundedJson(req, 512 * 1024);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const { slug, ...updates } = body;

    if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) {
      return NextResponse.json({ error: 'A valid product slug is required.' }, { status: 400 });
    }

    const existing = await db.product.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    const researchError = researchIntegrityError({ ...(existing as Record<string, unknown>), ...updates, slug });
    if (researchError) return NextResponse.json({ error: researchError }, { status: 400 });

    const stringified = stringifyProduct(updates);

    // Build update data only with provided fields
    const updateData: Record<string, unknown> = { contentOrigin: 'admin' };
    const allowedFields = [
      'title', 'image', 'gallery', 'excerpt', 'category', 'categorySlug',
      'subcategory', 'brand', 'brandSlug', 'features', 'pros', 'cons',
      'rating', 'ratingBreakdown', 'asin', 'merchant', 'affiliateUrl', 'priceUrl',
      'tags', 'authorSlug', 'reviewStatus', 'bestFor', 'summary', 'fullReview',
      'whoIsItFor', 'whoShouldSkip', 'specifications', 'relatedProducts', 'researchSources', 'ratingMethod', 'modelIdentifier',
    ];

    for (const field of allowedFields) {
      if (stringified[field] !== undefined) {
        updateData[field] = stringified[field];
      }
    }

    const product = await db.product.update({
      where: { slug },
      data: updateData,
    });

    return NextResponse.json(parseProduct(product as Record<string, unknown>));
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

// DELETE /api/products — Delete a product
// Body: { slug: string }
export async function DELETE(req: NextRequest) {
  const unauthorized = await requireAdminSession(req);
  if (unauthorized) return unauthorized;

  try {
    const parsed = await readBoundedJson(req, 4096);
    if (!parsed.ok) return parsed.response;
    const { slug } = parsed.data;

    if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) {
      return NextResponse.json({ error: 'A valid product slug is required.' }, { status: 400 });
    }

    const existing = await db.product.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    await db.product.delete({ where: { slug } });

    return NextResponse.json({ message: 'Product deleted successfully', slug });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
