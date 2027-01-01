import { NextRequest, NextResponse } from 'next/server';
import { products } from '@/data/products';
import { getCategoryBySlug } from '@/data/categories';
import { brands } from '@/data/brands';
import { rankGearFinderProducts, type GearFinderPriority } from '@/lib/product-decision';
import { readBoundedJson } from '@/lib/api-request-guard';

const PRIORITIES = new Set<GearFinderPriority>(['performance', 'portability', 'durability', 'value', 'design']);

export async function POST(request: NextRequest) {
  try {
    const parsed = await readBoundedJson(request, 4096);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const useCase = typeof body.useCase === 'string' ? body.useCase.trim() : '';
    const priority = body.priority;
    const brandPreference = typeof body.brandPreference === 'string' ? body.brandPreference.trim() : 'any';
    if (!category || !getCategoryBySlug(category)) return NextResponse.json({ error: 'Choose a valid product category.' }, { status: 400 });
    if (!useCase || useCase.length > 100) return NextResponse.json({ error: 'Enter a use case of 1 to 100 characters.' }, { status: 400 });
    if (typeof priority !== 'string' || !PRIORITIES.has(priority as GearFinderPriority)) return NextResponse.json({ error: 'Choose a valid priority.' }, { status: 400 });
    if (brandPreference !== 'any' && !brands.some((brand) => brand.slug === brandPreference)) return NextResponse.json({ error: 'Choose a valid brand preference.' }, { status: 400 });
    const recommendations = rankGearFinderProducts({ category, useCase, priority: priority as GearFinderPriority, brandPreference }, products, 3)
      .map(({ product, matchScore, explanation, label, evidence }) => ({ productSlug: product.slug, matchScore, explanation, label, evidence }));
    return NextResponse.json({
      recommendations,
      message: recommendations.length ? undefined : 'No catalogue products match this category yet. Try another category.',
      scoringNote: 'Preference alignment is calculated from recorded product fields. It is not a quality rating or hands-on test result.',
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch {
    return NextResponse.json({ error: 'Unable to process your Gear Finder answers.' }, { status: 400 });
  }
}
