import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { requireAdminSession } from '@/lib/require-admin-session';
import { buildCatalogueQualityReport } from '@/lib/catalogue-quality';

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    const [productRows, categoryRows, brandRows] = await Promise.all([
      db.product.findMany(),
      db.categoryDB.findMany(),
      db.brandDB.findMany(),
    ]);
    const report = buildCatalogueQualityReport({
      products: (productRows.length ? productRows : staticProducts) as Parameters<typeof buildCatalogueQualityReport>[0]['products'],
      categories: (categoryRows.length ? categoryRows : staticCategories) as Parameters<typeof buildCatalogueQualityReport>[0]['categories'],
      brands: (brandRows.length ? brandRows : staticBrands) as Parameters<typeof buildCatalogueQualityReport>[0]['brands'],
    });
    return NextResponse.json(report, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch {
    return NextResponse.json({ error: 'Catalogue health report is temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  }
}
