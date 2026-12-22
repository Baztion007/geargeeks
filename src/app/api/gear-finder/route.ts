import { NextRequest, NextResponse } from 'next/server';
import { products, getProductsByCategory } from '@/data/products';
import { getCategoryBySlug } from '@/data/categories';
import { brands } from '@/data/brands';

interface GearFinderRequest {
  category: string;
  useCase: string;
  priority: 'performance' | 'portability' | 'durability' | 'value' | 'design';
  brandPreference?: string;
}

interface GearFinderRecommendation {
  productSlug: string;
  matchScore: number;
  explanation: string;
  label: string;
}

const priorityKeywords: Record<GearFinderRequest['priority'], string[]> = {
  performance: ['performance', 'power', 'speed', 'fast', 'high-end', 'premium', 'pro', 'flagship'],
  portability: ['portable', 'lightweight', 'compact', 'travel', 'mini', 'slim', 'carry-on'],
  durability: ['durable', 'rugged', 'water-resistant', 'tough', 'weather', 'robust'],
  value: ['value', 'affordable', 'budget', 'reliable', 'essential', 'practical'],
  design: ['design', 'premium', 'elegant', 'sleek', 'aesthetic', 'beautiful', 'refined'],
};

function calculateMatchScore(product: (typeof products)[number], answers: GearFinderRequest): number {
  const useCase = answers.useCase.toLowerCase();
  const useCaseMatch = product.bestFor.some((item) =>
    item.toLowerCase().includes(useCase) || useCase.includes(item.toLowerCase())
  );
  const tagMatch = product.tags.some((tag) =>
    tag.toLowerCase().includes(useCase) || useCase.includes(tag.toLowerCase())
  );
  const searchableText = [
    product.title, product.excerpt, ...product.tags, ...product.bestFor,
    ...Object.values(product.features),
  ].join(' ').toLowerCase();
  const priorityHits = priorityKeywords[answers.priority].filter((word) =>
    searchableText.includes(word)
  ).length;
  const priorityScore = Math.min(20, priorityHits * 5);
  const brandScore = !answers.brandPreference || answers.brandPreference === 'any'
    ? 15
    : product.brandSlug === answers.brandPreference ? 15 : 0;

  // Scores reflect catalogue-field alignment, not product quality or test results.
  return Math.round(
    40 + (useCaseMatch ? 25 : tagMatch ? 15 : 0) + priorityScore + brandScore
  );
}

function explainMatch(
  product: (typeof products)[number],
  answers: GearFinderRequest
): string {
  const reasons: string[] = [];
  const useCase = answers.useCase.toLowerCase();
  if (product.bestFor.some((item) =>
    item.toLowerCase().includes(useCase) || useCase.includes(item.toLowerCase())
  )) {
    reasons.push(`Its listed use cases include ${answers.useCase.toLowerCase()}.`);
  } else if (product.tags.some((tag) =>
    tag.toLowerCase().includes(useCase) || useCase.includes(tag.toLowerCase())
  )) {
    reasons.push('Its catalogue tags overlap with your selected use case.');
  } else {
    reasons.push('It is in your selected product category.');
  }
  if (answers.brandPreference && answers.brandPreference !== 'any' && product.brandSlug === answers.brandPreference) {
    reasons.push(`It matches your ${product.brand} brand preference.`);
  }
  return reasons.join(' ');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Partial<GearFinderRequest>;
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const useCase = typeof body.useCase === 'string' ? body.useCase.trim() : '';
    const priority = body.priority;
    const brandPreference = typeof body.brandPreference === 'string' ? body.brandPreference.trim() : 'any';

    if (!category || !getCategoryBySlug(category)) {
      return NextResponse.json({ error: 'Choose a valid product category.' }, { status: 400 });
    }
    if (!useCase || useCase.length > 100) {
      return NextResponse.json({ error: 'Enter a use case of 1 to 100 characters.' }, { status: 400 });
    }
    if (!priority || !Object.hasOwn(priorityKeywords, priority)) {
      return NextResponse.json({ error: 'Choose a valid priority.' }, { status: 400 });
    }
    if (brandPreference !== 'any' && !brands.some((brand) => brand.slug === brandPreference)) {
      return NextResponse.json({ error: 'Choose a valid brand preference.' }, { status: 400 });
    }

    const answers: GearFinderRequest = { category, useCase, priority, brandPreference };
    const categoryProducts = getProductsByCategory(category);
    if (categoryProducts.length === 0) {
      return NextResponse.json({
        recommendations: [],
        message: 'There are no products in this category yet. Try another category.',
      });
    }

    const ranked = categoryProducts
      .map((product) => ({ product, score: calculateMatchScore(product, answers) }))
      .sort((a, b) => b.score - a.score || a.product.title.localeCompare(b.product.title))
      .slice(0, 3);

    const labels = ['Closest Catalogue Match', 'Another Option', 'Also in This Category'];
    const recommendations: GearFinderRecommendation[] = ranked.map(({ product, score }, index) => ({
      productSlug: product.slug,
      matchScore: score,
      explanation: explainMatch(product, answers),
      label: labels[index],
    }));

    return NextResponse.json({ recommendations });
  } catch {
    return NextResponse.json({ error: 'Unable to process your Gear Finder answers.' }, { status: 400 });
  }
}
