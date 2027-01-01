'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useDataStore, useEnsureData } from '@/lib/data-store';
import { resolveHydratedRecords } from '@/lib/server-content';
import { useRouterStore } from '@/lib/router';
import { buyingGuides } from '@/data/buying-guides';
import { getGuidesForCategory } from '@/lib/guide-discovery';
import { getRelatedBlogPostsForCategory } from '@/lib/content-clusters';
import { Breadcrumbs } from '@/components/affiliate/Breadcrumbs';
import { ProductCard } from '@/components/affiliate/ProductCard';
import { CheckPriceButton } from '@/components/affiliate/AffiliateLink';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  SlidersHorizontal,
  PackageOpen,
  X,
  Compass,
  Clock,
  ArrowRight,
  Award,
  Sparkles,
  Package,
  ChevronRight,
  Filter,
} from 'lucide-react';
import type { Category, GuideType } from '@/lib/types';
import { rankRelatedCategories } from '@/lib/discovery';
import { generateCategoryPageJsonLd, generateCategoryMeta } from '@/lib/seo';
import { JsonLdScript } from '@/components/affiliate/JsonLdScript';
import { useSeoMeta } from '@/lib/use-seo-meta';
import { assetUrl } from '@/lib/utils';

interface CategoryPageProps {
  categorySlug: string;
  initialCategory?: Category;
  initialCategories?: Category[];
  initialBrands?: import('@/lib/types').Brand[];
  initialProducts?: import('@/lib/types').Product[];
  initialBlogPosts?: import('@/lib/types').BlogPost[];
}

type SortOption = 'featured' | 'newest';
type BestForFilter = 'all' | string;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
];

// ─── Category accent color mapping ──────────────────────────────────────
const CATEGORY_ACCENT_MAP: Record<string, string> = {
  'travel-gear': 'category-accent-travel',
  'travel-gadgets': 'category-accent-gadgets',
  'electronics': 'category-accent-electronics',
  'home-office': 'category-accent-home-office',
  'fitness': 'category-accent-fitness',
  'outdoor': 'category-accent-outdoor',
  'audio': 'category-accent-audio',
  'luggage': 'category-accent-luggage',
};

// ─── Guide type badge styling ──────────────────────────────────────────────
function getGuideTypeBadge(type: GuideType) {
  switch (type) {
    case 'best-products':
      return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs"><Award className="w-3 h-3 mr-1" />Best Products</Badge>;
    case 'comparison':
      return <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-200 text-xs"><Sparkles className="w-3 h-3 mr-1" />Comparison</Badge>;
    case 'brand-review':
      return <Badge className="bg-violet-100 text-violet-800 hover:bg-violet-200 text-xs"><Package className="w-3 h-3 mr-1" />Brand Review</Badge>;
    case 'category-guide':
      return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs"><Compass className="w-3 h-3 mr-1" />Category Guide</Badge>;
    default:
      return null;
  }
}

export function CategoryPage({ categorySlug, initialCategory, initialCategories, initialBrands, initialProducts, initialBlogPosts }: CategoryPageProps) {
  useEnsureData();
  const storeProducts = useDataStore((s) => s.products);
  const storeCategories = useDataStore((s) => s.categories);
  const storeBrands = useDataStore((s) => s.brands);
  const storeBlogPosts = useDataStore((s) => s.blogPosts);
  const blogPostsFetchedOnce = useDataStore((s) => s.blogPostsFetchedOnce);
  const blogPostsError = useDataStore((s) => s.blogPostsError);
  const productsFetchedOnce = useDataStore((s) => s.productsFetchedOnce);
  const productsError = useDataStore((s) => s.productsError);
  const categoriesFetchedOnce = useDataStore((s) => s.categoriesFetchedOnce);
  const categoriesError = useDataStore((s) => s.categoriesError);
  const brandsFetchedOnce = useDataStore((s) => s.brandsFetchedOnce);
  const brandsError = useDataStore((s) => s.brandsError);
  const products = resolveHydratedRecords(storeProducts, initialProducts, productsFetchedOnce, productsError);
  const categories = resolveHydratedRecords(storeCategories, initialCategories, categoriesFetchedOnce, categoriesError);
  const brands = resolveHydratedRecords(storeBrands, initialBrands, brandsFetchedOnce, brandsError);
  const blogPosts = resolveHydratedRecords(storeBlogPosts, initialBlogPosts, blogPostsFetchedOnce, blogPostsError);
  const goToCategory = useRouterStore((s) => s.goToCategory);
  const category = categories.find((c) => c.slug === categorySlug) ?? initialCategory;

  // Update SEO meta tags for this category
  useSeoMeta(category ? generateCategoryMeta(category) : undefined);

  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [bestForFilter, setBestForFilter] = useState<BestForFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('featured');

  // Sticky filter scroll detection
  const filterBarRef = useRef<HTMLDivElement>(null);
  const [isFilterScrolled, setIsFilterScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (filterBarRef.current) {
        const rect = filterBarRef.current.getBoundingClientRect();
        setIsFilterScrolled(rect.top <= 0);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const accentClass = CATEGORY_ACCENT_MAP[categorySlug] || 'category-accent-audio';
  // The Kitchen & Dining database record may contain an outdated or empty banner URL.
  // Use the existing bundled kitchen-category image so the hero remains visible.
  const categoryHeroImage = categorySlug === 'kitchen-and-dining'
    ? assetUrl('/images/category-kettles.jpg')
    : category?.image;

  const categoryProducts = useMemo(
    () => products.filter((p) => p.categorySlug === categorySlug),
    [products, categorySlug]
  );
  const categoryProductCount = categoryProducts.length;

  // Get brands for this category
  const categoryBrands = useMemo(
    () => brands.filter((b) => b.categories.includes(categorySlug)),
    [brands, categorySlug]
  );

  // Get unique bestFor values from products in this category
  const bestForOptions = useMemo(() => {
    const allBestFor = categoryProducts.flatMap((p) => p.bestFor || []);
    return [...new Set(allBestFor)].sort();
  }, [categoryProducts]);

  // Get buying guides for this category
  const categoryGuides = useMemo(
    () => getGuidesForCategory(categorySlug, buyingGuides, products),
    [categorySlug, products]
  );

  // Match editorial articles to this category without arbitrary fallback links.
  const categoryArticles = useMemo(
    () => category ? getRelatedBlogPostsForCategory(categorySlug, category.name, blogPosts, products, 4) : [],
    [blogPosts, category, categorySlug, products]
  );

  // Show only categories with a real shared brand or product-topic signal.
  const relatedCategories = useMemo(
    () => rankRelatedCategories(categorySlug, categories, products, 6),
    [categorySlug, categories, products]
  );

  const filteredProducts = useMemo(() => {
    let result = [...categoryProducts];

    // Brand filter
    if (brandFilter !== 'all') {
      result = result.filter((p) => p.brandSlug === brandFilter);
    }

    // BestFor filter
    if (bestForFilter !== 'all') {
      result = result.filter((p) => p.bestFor?.includes(bestForFilter));
    }

    // Sort
    switch (sortOption) {
      case 'newest':
        result.sort(
          (a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
        break;
      case 'featured':
      default:
        break;
    }

    return result;
  }, [categoryProducts, brandFilter, bestForFilter, sortOption]);

  const hasActiveFilters = brandFilter !== 'all' || bestForFilter !== 'all';

  const clearFilters = () => {
    setBrandFilter('all');
    setBestForFilter('all');
  };

  // Category not found
  if (!category) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 bg-gray-50 dark:bg-gray-900">
        <PackageOpen size={64} className="text-gray-300 dark:text-gray-600 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          Category Not Found
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-center">
          The category you&apos;re looking for doesn&apos;t exist.
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          {categories.map((cat) => (
            <Button
              key={cat.slug}
              variant="outline"
              onClick={() => goToCategory(cat.slug)}
              className="text-sm"
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gray-50 dark:bg-gray-900 ${accentClass}`}>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Category structured data for SEO */}
        <JsonLdScript data={generateCategoryPageJsonLd(category, categoryProducts)} />
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            {
              label: category.name,
              route: { page: 'category', slug: categorySlug },
            },
          ]}
        />

        {/* ─── Parallax-style Hero Section ─────────────────────────────── */}
        <div className="relative rounded-2xl overflow-hidden mb-6 shadow-xl ring-1 ring-black/5">
          <div className="aspect-[16/9] sm:aspect-[21/9] lg:aspect-[3/1] relative">
            {categoryHeroImage ? (
              <img
                src={categoryHeroImage}
                alt={category.name}
                className="w-full h-full object-cover scale-105"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  if (target.nextElementSibling) (target.nextElementSibling as HTMLElement).style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className="w-full h-full absolute inset-0 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] items-center justify-center"
              style={{ display: categoryHeroImage ? 'none' : 'flex' }}
            >
              <Compass className="w-16 h-16 text-white/30" />
            </div>

            {/* Strong gradient overlay */}
            <div className="absolute inset-0 parallax-hero-gradient" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            {/* Category accent tint */}
            <div className="absolute inset-0 opacity-20" style={{ background: `linear-gradient(135deg, var(--accent-color, #f59e0b), transparent 60%)` }} />

            {/* ─── Decorative Floating Shapes ────────────────────────────── */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-[8%] right-[6%] w-20 h-20 rounded-full border-2 border-white/10 bg-white/5 hero-float-1" />
              <div className="absolute top-[25%] right-[20%] w-12 h-12 rounded-lg border border-white/10 bg-white/5 hero-float-2" style={{ animationDelay: '1s' }} />
              <div className="absolute bottom-[15%] right-[10%] w-16 h-16 rounded-full border border-white/8 bg-white/3 hero-float-3" style={{ animationDelay: '2s' }} />
              <div className="absolute top-[40%] right-[35%] w-8 h-8 rounded-md border border-white/6 bg-white/3 hero-float-slow" style={{ animationDelay: '3s' }} />
              {/* Accent color floating dots */}
              <div className="absolute top-[15%] left-[55%] w-4 h-4 rounded-full hero-float-fast" style={{ background: 'var(--accent-color, #f59e0b)', opacity: 0.25, animationDelay: '0.5s' }} />
              <div className="absolute bottom-[25%] right-[30%] w-3 h-3 rounded-full hero-float-2" style={{ background: 'var(--accent-color, #f59e0b)', opacity: 0.2, animationDelay: '1.5s' }} />
              <div className="absolute top-[50%] right-[8%] w-6 h-6 rounded-full hero-float-1" style={{ background: 'var(--accent-color, #f59e0b)', opacity: 0.15, animationDelay: '2.5s' }} />
            </div>

            {/* Hero Content */}
            <div className="absolute inset-0 flex items-center">
              <div className="px-4 sm:px-6 md:px-10 max-w-2xl">
                <Badge className="mb-3 text-xs font-semibold pulse-badge-enhanced" style={{ background: 'var(--accent-light, rgba(251, 191, 36, 0.2))', color: 'var(--accent-color, #f59e0b)', borderColor: 'var(--accent-glow, rgba(251, 191, 36, 0.25))', borderWidth: '1px' }}>
                  <Package className="w-3 h-3 mr-1" />
                  {categoryProductCount} Product{categoryProductCount !== 1 ? 's' : ''}
                </Badge>
                <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-5xl font-extrabold text-white mb-3 tracking-tight">
                  {category.name}
                </h1>
                <p className="text-xs sm:text-sm md:text-base text-gray-300 leading-relaxed max-w-lg">
                  {category.description}
                </p>
              </div>
            </div>
          </div>
          {/* Bottom accent bar */}
          <div className="h-1" style={{ background: `linear-gradient(90deg, var(--accent-color, #f59e0b), transparent)` }} />
        </div>

        {/* Buying Guides for this category */}
        {categoryGuides.length > 0 && (
          <div className="mb-6 section-entrance">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-500" />
              Buying Guides
            </h2>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {categoryGuides.map((guide) => (
                <a key={guide.id} href={`/guides/${guide.slug}`} className="block shrink-0 w-72">
                  <Card className="group hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 card-hover-lift">

                  <div className="aspect-video overflow-hidden relative">
                    <img
                      src={guide.image}
                      alt={guide.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        if (target.nextElementSibling) (target.nextElementSibling as HTMLElement).style.display = 'flex';
                      }}
                    />
                    <div
                      className="w-full h-full items-center justify-center bg-gradient-to-br from-sky-800 to-teal-700"
                      style={{ display: 'none' }}
                    >
                      <Compass className="w-10 h-10 text-white/30" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    <div className="absolute top-2 left-2">
                      {getGuideTypeBadge(guide.guideType)}
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 line-clamp-2 mb-1">
                      {guide.title}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {guide.readingTime} min
                      </span>
                      <span>{guide.recommendedProducts.length} products</span>
                    </div>
                  </CardContent>
                </Card>
                  </a>
              ))}
            </div>
          </div>
        )}

        {/* Editorial reading path: only articles in the same category are surfaced. */}
        {categoryArticles.length > 0 && (
          <section className="mb-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 section-entrance" aria-labelledby="category-reading-heading">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">Keep researching</p>
                <h2 id="category-reading-heading" className="text-lg font-bold text-gray-900 dark:text-white">Latest {category.name} Articles</h2>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">Editorial reading</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {categoryArticles.map((post) => (
                <a key={post.slug} href={`/blog/${post.slug}`} className="group block rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-amber-400 dark:hover:border-amber-500 transition-colors">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{post.readingTime} min read</span>
                  <span className="mt-1 block font-semibold text-sm text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">{post.title}</span>
                  <span className="mt-2 block text-xs leading-relaxed text-gray-600 dark:text-gray-400 line-clamp-2">{post.excerpt}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">Read article <ArrowRight className="w-3 h-3" /></span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* ─── Active Filters Breadcrumb Trail ──────────────────────────── */}
        {hasActiveFilters && (
          <div className="mb-3 flex items-center gap-2 flex-wrap animate-fade-in">
            <Filter className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Active:</span>
            {brandFilter !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                Brand: {categoryBrands.find(b => b.slug === brandFilter)?.name || brandFilter}
                <button onClick={() => setBrandFilter('all')} className="ml-0.5 hover:text-amber-600"><X size={10} /></button>
              </Badge>
            )}
            {bestForFilter !== 'all' && (
              <Badge variant="secondary" className="text-xs gap-1 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                Best for: {bestForFilter}
                <button onClick={() => setBestForFilter('all')} className="ml-0.5 hover:text-amber-600"><X size={10} /></button>
              </Badge>
            )}
            <button
              onClick={clearFilters}
              className="text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-medium ml-1 flex items-center gap-1"
            >
              <X size={10} />
              Clear all
            </button>
          </div>
        )}

        {/* ─── Sticky Filter Bar ────────────────────────────────────────── */}
        <div
          ref={filterBarRef}
          className={`sticky-filter-bar rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-4 ${isFilterScrolled ? 'is-scrolled' : 'bg-white dark:bg-gray-800'}`}
        >
          <div className="flex items-center gap-2 mb-3">
            <SlidersHorizontal size={16} style={{ color: 'var(--accent-color, #f59e0b)' }} />
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Filters & Sort</span>
            {!hasActiveFilters && isFilterScrolled && (
              <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">{filteredProducts.length} results</span>
            )}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="ml-auto flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-medium"
              >
                <X size={12} />
                Clear all
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {/* Brand Select */}
            <Select
              value={brandFilter}
              onValueChange={(v) => setBrandFilter(v)}
            >
              <SelectTrigger className="w-full sm:w-[160px] text-sm rounded-full dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600" size="sm">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent className="dark:bg-gray-800 dark:border-gray-600">
                <SelectItem value="all" className="dark:text-gray-200 dark:focus:bg-gray-700">All Brands</SelectItem>
                {categoryBrands.map((brand) => (
                  <SelectItem key={brand.slug} value={brand.slug} className="dark:text-gray-200 dark:focus:bg-gray-700">
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* BestFor Select */}
            {bestForOptions.length > 0 && (
              <Select
                value={bestForFilter}
                onValueChange={(v) => setBestForFilter(v)}
              >
                <SelectTrigger className="w-full sm:w-[180px] text-sm rounded-full dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600" size="sm">
                  <SelectValue placeholder="Best For" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-600">
                  <SelectItem value="all" className="dark:text-gray-200 dark:focus:bg-gray-700">All Use Cases</SelectItem>
                  {bestForOptions.map((bf) => (
                    <SelectItem key={bf} value={bf} className="dark:text-gray-200 dark:focus:bg-gray-700">
                      {bf}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Sort Select */}
            <Select
              value={sortOption}
              onValueChange={(v) => setSortOption(v as SortOption)}
            >
              <SelectTrigger className="w-full sm:w-[160px] text-sm rounded-full dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600" size="sm">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent className="dark:bg-gray-800 dark:border-gray-600">
                {SORT_OPTIONS.map((so) => (
                  <SelectItem key={so.value} value={so.value} className="dark:text-gray-200 dark:focus:bg-gray-700">
                    {so.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Products in {category.name}
        </h2>

        {/* ─── Product Grid with Pattern Background ─────────────────────── */}
        {filteredProducts.length > 0 ? (
          <div className="relative rounded-2xl p-4 grid-pattern-bg">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {filteredProducts.map((product, index) => (
                <div key={product.id} className={`card-entrance card-entrance-delay-${Math.min(index + 1, 12)}`}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-10 mb-6 text-center">
            <PackageOpen size={48} className="text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
              No products match your filters
            </h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
              Try adjusting your brand, rating, or use case filter to see more results.
            </p>
            <Button
              onClick={clearFilters}
              className="bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-semibold"
            >
              Clear Filters
            </Button>
          </div>
        )}

        {/* Category Description */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mb-6 section-entrance category-accent-border">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            About {category.name}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
            {category.description}
          </p>
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Browse our full selection of {category.name.toLowerCase()} above. We
              focus on clear product information, practical comparisons, and transparent buying considerations.
            </p>
          </div>
        </div>

        {/* Related Categories */}
        {relatedCategories.length > 0 && (
          <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 section-entrance">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              Explore Other Categories
            </h3>
            <div className="flex flex-wrap gap-2">
              {relatedCategories.map((cat) => (
                <a key={cat.slug} href={`/categories/${cat.slug}`} className="inline-flex items-center rounded-md border px-3 py-2 text-xs text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-amber-500 hover:text-amber-600 dark:hover:border-amber-400 dark:hover:text-amber-400">
                  {cat.name}
                  <ArrowRight className="w-3 h-3 ml-1" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Brands in this category */}
        {categoryBrands.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 section-entrance">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              Brands in {category.name}
            </h3>
            <div className="flex flex-wrap gap-2">
              {categoryBrands.map((brand) => (
                <a key={brand.slug} href={`/brands/${brand.slug}`} className="inline-flex items-center rounded-md border px-3 py-2 text-xs text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-amber-500 hover:text-amber-600 dark:hover:border-amber-400 dark:hover:text-amber-400">
                  {brand.name}
                  <ChevronRight className="w-3 h-3 ml-1" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
