'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useDataStore, useEnsureData, searchProducts } from '@/lib/data-store';
import { matchesSearchQuery } from '@/lib/search-utils';
import { buyingGuides } from '@/data/buying-guides';
import { useRouterStore } from '@/lib/router';
import { Breadcrumbs } from '@/components/affiliate/Breadcrumbs';
import { ProductCard } from '@/components/affiliate/ProductCard';
import { StarRating } from '@/components/affiliate/RatingBar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Search,
  PackageOpen,
  Explore TopicsUp,
  Package,
  Building2,
  BookOpen,
  FileText,
  Clock,
  ArrowRight,
  Compass,
  Tag,
  X,
  Keyboard,
  History,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface SearchPageProps {
  query: string;
}

// Recent searches localStorage key
const RECENT_SEARCHES_KEY = 'geargeekz-recent-searches';
const MAX_RECENT_SEARCHES = 5;

function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function saveRecentSearch(query: string) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRecentSearches();
    const filtered = existing.filter((s) => s.toLowerCase() !== query.toLowerCase());
    const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

function clearRecentSearches() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore
  }
}

type SearchTab = 'all' | 'products' | 'categories' | 'brands' | 'guides' | 'blog';

interface SearchResultGroup {
  products: ReturnType<typeof useDataStore.getState>['products'];
  categories: ReturnType<typeof useDataStore.getState>['categories'];
  brands: ReturnType<typeof useDataStore.getState>['brands'];
  guides: typeof buyingGuides;
  blogs: ReturnType<typeof useDataStore.getState>['blogPosts'];
}

export function SearchPage({ query }: SearchPageProps) {
  useEnsureData();
  const products = useDataStore((s) => s.products);
  const categories = useDataStore((s) => s.categories);
  const brands = useDataStore((s) => s.brands);
  const blogPosts = useDataStore((s) => s.blogPosts);
  const [searchInput, setSearchInput] = useState(query);
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debouncedInput, setDebouncedInput] = useState('');
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const goToSearch = useRouterStore((s) => s.goToSearch);
  const goToCategory = useRouterStore((s) => s.goToCategory);
  const goToBrand = useRouterStore((s) => s.goToBrand);
  const goToBuyingGuide = useRouterStore((s) => s.goToBuyingGuide);
  const goToBlogPost = useRouterStore((s) => s.goToBlogPost);
  const goHome = useRouterStore((s) => s.goHome);

  useEffect(() => {
    setMounted(true);
    setRecentSearches(getRecentSearches());
  }, []);

  // Keep the input and selected result tab in sync when navigation changes the URL query.
  useEffect(() => {
    setSearchInput(query);
    setActiveTab('all');
    setShowSuggestions(false);
    setSuggestionIndex(-1);
  }, [query]);

  // Debounce search input for suggestions (300ms)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedInput(searchInput);
    }, 300);
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchInput]);

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Build suggestions list based on debounced input
  const suggestions = useMemo(() => {
    const q = debouncedInput.toLowerCase().trim();
    const items: { type: 'topic' | 'recent' | 'product' | 'category'; text: string; slug?: string }[] = [];

    if (!q) {
      // Show recent searches and topics that exist in the current catalogue.
      recentSearches.slice(0, 5).forEach((s) => {
        items.push({ type: 'recent', text: s });
      });
      const topics = [...new Set([
        ...categories.map((category) => category.name),
        ...products.flatMap((product) => product.tags),
      ])].slice(0, 8);
      topics.forEach((topic) => {
        if (!recentSearches.some((recent) => recent.toLowerCase() === topic.toLowerCase())) {
          items.push({ type: 'topic', text: topic });
        }
      });
    } else {
      // Product suggestions
      const matchingProducts = products
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)) ||
            p.brand.toLowerCase().includes(q)
        )
        .slice(0, 3);
      matchingProducts.forEach((p) => {
        items.push({ type: 'product', text: p.title, slug: p.slug });
      });

      // Category suggestions
      categories
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.slug.includes(q)
        )
        .forEach((c) => {
          items.push({ type: 'category', text: c.name, slug: c.slug });
        });
    }

    return items;
  }, [debouncedInput, recentSearches, products, categories]);

  // Save search to recent when query changes
  useEffect(() => {
    if (query.trim()) {
      saveRecentSearch(query.trim());
      setRecentSearches(getRecentSearches());
    }
  }, [query]);

  // Search across all content types
  const searchResults = useMemo<SearchResultGroup>(() => {
    const q = query.toLowerCase().trim();
    if (!q) return { products: [], categories: [], brands: [], guides: [], blogs: [] };

    return {
      products: searchProducts(products, query),
      categories: categories.filter((c) => matchesSearchQuery(query, [c.name, c.description, c.slug].join(' '))),
      brands: brands.filter((b) => matchesSearchQuery(query, [b.name, b.description, b.slug].join(' '))),
      guides: buyingGuides.filter((g) => matchesSearchQuery(query, [g.title, g.excerpt, g.category, g.guideType].join(' '))),
      blogs: blogPosts.filter((b) => matchesSearchQuery(query, [b.title, b.excerpt, b.category, ...b.tags].join(' '))),
    };
  }, [query, products, categories, brands, blogPosts]);

  const totalResults =
    searchResults.products.length +
    searchResults.categories.length +
    searchResults.brands.length +
    searchResults.guides.length +
    searchResults.blogs.length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      goToSearch(trimmed);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionSelect = useCallback(
    (suggestion: { type: string; text: string; slug?: string }) => {
      if (suggestion.type === 'category' && suggestion.slug) {
        goToCategory(suggestion.slug);
      } else {
        setSearchInput(suggestion.text);
        goToSearch(suggestion.text);
      }
      setShowSuggestions(false);
      setSuggestionIndex(-1);
    },
    [goToCategory, goToSearch]
  );

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!showSuggestions || suggestions.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggestionIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggestionIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      } else if (e.key === 'Enter' && suggestionIndex >= 0) {
        e.preventDefault();
        handleSuggestionSelect(suggestions[suggestionIndex]);
      } else if (e.key === 'Escape') {
        setShowSuggestions(false);
        setSuggestionIndex(-1);
      }
    },
    [showSuggestions, suggestions, suggestionIndex, handleSuggestionSelect]
  );

  const handleTagClick = (tag: string) => {
    setSearchInput(tag);
    goToSearch(tag);
  };

  const handleClearRecentSearches = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  // Get suggested tags that aren't the current query
  const suggestedTags = useMemo(() => {
    const q = query.toLowerCase().trim();
    const counts = new Map<string, number>();
    const add = (value: string) => {
      const tag = value.trim().replace(/\\s+/g, ' ');
      if (!tag || tag.length > 48) return;
      const key = tag.toLowerCase();
      if (q && (key.includes(q) || q.includes(key))) return;
      const existing = [...counts.keys()].find((item) => item.toLowerCase() === key);
      const label = existing || tag;
      counts.set(label, (counts.get(label) || 0) + 1);
    };
    categories.forEach((category) => add(category.name));
    brands.forEach((brand) => add(brand.name));
    products.forEach((product) => product.tags.forEach(add));
    blogPosts.forEach((post) => post.tags.forEach(add));
    buyingGuides.forEach((guide) => add(guide.category));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [query, categories, brands, products, blogPosts]);

  // Tab config with counts
  const tabs: { key: SearchTab; label: string; count: number; icon: React.ElementType }[] = [
    { key: 'all', label: 'All', count: totalResults, icon: Search },
    { key: 'products', label: 'Products', count: searchResults.products.length, icon: Package },
    { key: 'categories', label: 'Categories', count: searchResults.categories.length, icon: Compass },
    { key: 'brands', label: 'Brands', count: searchResults.brands.length, icon: Building2 },
    { key: 'guides', label: 'Guides', count: searchResults.guides.length, icon: BookOpen },
    { key: 'blog', label: 'Blog', count: searchResults.blogs.length, icon: FileText },
  ];

  // Determine placeholder with keyboard shortcut
  const searchPlaceholder = typeof navigator !== 'undefined' && /Mac|iPhone|iPod/.test(navigator.userAgent)
    ? 'Search gear, reviews, guides... (⌘K)'
    : 'Search gear, reviews, guides... (Ctrl+K)';

  // No results state
  if (totalResults === 0 && query.trim()) {
    return (
      <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Breadcrumbs items={[{ label: `Search: "${query}"` }]} />

          {/* Search Bar */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="pl-10 h-10 text-sm bg-transparent dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
              <Button type="submit" className="bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-semibold h-10 px-6">
                <Search size={16} className="mr-1" />
                Search
              </Button>
            </form>
          </div>

          {/* Result Count Summary - 0 results */}
          <div className="mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-semibold text-gray-900 dark:text-white">0 results</span> for{' '}
              <span className="font-semibold text-gray-900 dark:text-white">&ldquo;{query}&rdquo;</span>
            </p>
          </div>

          {/* No Results */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
            <div className="text-center mb-8">
              <PackageOpen size={56} className="text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No results found</h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md mx-auto">
                We couldn&apos;t find anything matching &ldquo;{query}&rdquo;. Try different keywords, check your spelling, or browse our suggestions below.
              </p>
              {/* Helpful suggestions */}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Badge variant="outline" className="text-xs text-gray-500 dark:text-gray-400">
                  <Sparkles size={10} className="mr-1" />
                  Try broader terms
                </Badge>
                <Badge variant="outline" className="text-xs text-gray-500 dark:text-gray-400">
                  <Sparkles size={10} className="mr-1" />
                  Check spelling
                </Badge>
                <Badge variant="outline" className="text-xs text-gray-500 dark:text-gray-400">
                  <Sparkles size={10} className="mr-1" />
                  Use fewer words
                </Badge>
              </div>
            </div>

            {/* Recent Searches */}
            {mounted && recentSearches.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <History size={16} className="text-gray-400" />
                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Recent Searches</h3>
                  </div>
                  <button
                    onClick={handleClearRecentSearches}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => handleTagClick(term)}
                      className="px-3 py-1.5 bg-gray-50 dark:bg-gray-700 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-gray-600 dark:text-gray-300 hover:text-amber-700 dark:hover:text-amber-300 text-xs rounded-full border border-gray-200 dark:border-gray-600 hover:border-amber-300 dark:hover:border-amber-700 transition-colors flex items-center gap-1.5"
                    >
                      <Clock size={10} className="text-gray-400" />
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Popular Search Suggestions */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <Explore TopicsUp size={16} className="text-[#febd69]" />
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Explore Topics</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestedTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => handleTagClick(tag)}
                    className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-[#febd69] hover:text-[#131921] text-gray-600 dark:text-gray-300 text-xs rounded-full border border-gray-200 dark:border-gray-600 hover:border-[#febd69] transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Browse All Categories */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Browse Categories</h3>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Button
                    key={cat.slug}
                    variant="outline"
                    size="sm"
                    onClick={() => goToCategory(cat.slug)}
                    className="text-xs hover:border-[#febd69] hover:text-[#131921] dark:hover:text-[#febd69]"
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[{ label: `Search: "${query}"` }]} />

        {/* Search Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4 relative">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setShowSuggestions(true);
                    setSuggestionIndex(-1);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={searchPlaceholder}
                  className="pl-10 h-10 text-sm bg-transparent dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setDebouncedInput('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <Button type="submit" className="bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-semibold h-10 px-6">
                <Search size={16} className="mr-1" />
                Search
              </Button>
            </form>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestionsRef}
                className="absolute left-0 right-0 top-full mt-1 mx-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto"
              >
                {/* Group by type */}
                {suggestions.some((s) => s.type === 'recent') && (
                  <div>
                    <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <History size={12} />
                        Recent
                      </div>
                      <button
                        onClick={() => {
                          handleClearRecentSearches();
                        }}
                        className="text-[10px] text-gray-400 hover:text-red-500 flex items-center gap-0.5"
                      >
                        <Trash2 size={10} />
                        Clear
                      </button>
                    </div>
                    {suggestions
                      .filter((s) => s.type === 'recent')
                      .map((s, idx) => {
                        const globalIdx = suggestions.indexOf(s);
                        return (
                          <button
                            key={`recent-${idx}`}
                            onClick={() => handleSuggestionSelect(s)}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${
                              suggestionIndex === globalIdx
                                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}
                          >
                            <Clock size={14} className="text-gray-400 shrink-0" />
                            <span className="truncate">{s.text}</span>
                          </button>
                        );
                      })}
                  </div>
                )}

                {suggestions.some((s) => s.type === 'topic') && (
                  <div>
                    <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <Explore TopicsUp size={12} />
                        Explore Topics
                      </div>
                    </div>
                    {suggestions
                      .filter((s) => s.type === 'topic')
                      .map((s, idx) => {
                        const globalIdx = suggestions.indexOf(s);
                        return (
                          <button
                            key={`topic-${idx}`}
                            onClick={() => handleSuggestionSelect(s)}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${
                              suggestionIndex === globalIdx
                                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}
                          >
                            <Explore TopicsUp size={14} className="text-amber-500 shrink-0" />
                            <span className="truncate">{s.text}</span>
                          </button>
                        );
                      })}
                  </div>
                )}

                {suggestions.some((s) => s.type === 'product') && (
                  <div>
                    <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <Package size={12} />
                        Products
                      </div>
                    </div>
                    {suggestions
                      .filter((s) => s.type === 'product')
                      .map((s, idx) => {
                        const globalIdx = suggestions.indexOf(s);
                        return (
                          <button
                            key={`product-${idx}`}
                            onClick={() => handleSuggestionSelect(s)}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${
                              suggestionIndex === globalIdx
                                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}
                          >
                            <Package size={14} className="text-[#febd69] shrink-0" />
                            <span className="truncate">{s.text}</span>
                          </button>
                        );
                      })}
                  </div>
                )}

                {suggestions.some((s) => s.type === 'category') && (
                  <div>
                    <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        <Compass size={12} />
                        Categories
                      </div>
                    </div>
                    {suggestions
                      .filter((s) => s.type === 'category')
                      .map((s, idx) => {
                        const globalIdx = suggestions.indexOf(s);
                        return (
                          <button
                            key={`category-${idx}`}
                            onClick={() => handleSuggestionSelect(s)}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${
                              suggestionIndex === globalIdx
                                ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}
                          >
                            <Compass size={14} className="text-emerald-500 shrink-0" />
                            <span className="truncate">{s.text}</span>
                            <ArrowRight size={12} className="ml-auto text-gray-400" />
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </div>

        {/* Recent Searches - shown when no active query */}
        {mounted && !query.trim() && recentSearches.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <History size={16} className="text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Recent Searches</h3>
              </div>
              <button
                onClick={handleClearRecentSearches}
                className="text-xs text-gray-400 hover:text-red-500 transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => handleTagClick(term)}
                  className="px-3 py-1.5 bg-white dark:bg-gray-800 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-gray-600 dark:text-gray-300 hover:text-amber-700 dark:hover:text-amber-300 text-xs rounded-full border border-gray-200 dark:border-gray-600 hover:border-amber-300 dark:hover:border-amber-700 transition-colors flex items-center gap-1.5"
                >
                  <Clock size={10} className="text-gray-400" />
                  {term}
                  <X size={10} className="text-gray-300 dark:text-gray-600 ml-1" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Explore Topics - shown when no active query */}
        {mounted && !query.trim() && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Explore TopicsUp size={16} className="text-[#febd69]" />
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Explore Topics</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleTagClick(tag)}
                  className="px-3 py-1.5 bg-white dark:bg-gray-800 hover:bg-[#febd69] hover:text-[#131921] text-gray-600 dark:text-gray-300 text-xs rounded-full border border-gray-200 dark:border-gray-600 hover:border-[#febd69] transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results Count */}
        {query.trim() && (
          <div className="mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing{' '}
              <span className="font-semibold text-gray-900 dark:text-white">{totalResults}</span>{' '}
              result{totalResults !== 1 ? 's' : ''} for{' '}
              <span className="font-semibold text-gray-900 dark:text-white">&ldquo;{query}&rdquo;</span>
              {' '}across {tabs.filter((t) => t.count > 0).length} categor{tabs.filter((t) => t.count > 0).length !== 1 ? 'ies' : 'y'}
            </p>
          </div>
        )}

        {/* Tabs */}
        {query.trim() && (
          <div className="flex gap-1 overflow-x-auto pb-2 mb-6 border-b border-gray-200 dark:border-gray-700">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap transition-colors ${
                    activeTab === tab.key
                      ? 'text-[#131921] dark:text-white tab-active-indicator'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                  {tab.count > 0 && (
                    <Badge className={`ml-1 text-[10px] px-1.5 py-0 ${
                      activeTab === tab.key
                        ? 'bg-[#febd69] text-[#131921]'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      {tab.count}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Results Content */}
        {query.trim() && (
          <div className="space-y-8">
            {/* Products Section */}
            {(activeTab === 'all' || activeTab === 'products') && searchResults.products.length > 0 && (
              <section>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Package size={18} className="text-[#febd69]" />
                      Products ({searchResults.products.length})
                    </h2>
                    {searchResults.products.length > 4 && (
                      <button
                        onClick={() => setActiveTab('products')}
                        className="text-sm text-[#007185] dark:text-[#5cc7d4] hover:underline flex items-center gap-1"
                      >
                        View all <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                )}
                <div className={`grid gap-4 ${
                  activeTab === 'products'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}>
                  {(activeTab === 'all' ? searchResults.products.slice(0, 4) : searchResults.products).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            )}

            {/* Categories Section */}
            {(activeTab === 'all' || activeTab === 'categories') && searchResults.categories.length > 0 && (
              <section>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Compass size={18} className="text-[#febd69]" />
                      Categories ({searchResults.categories.length})
                    </h2>
                  </div>
                )}
                <div className={`grid gap-3 ${
                  activeTab === 'categories'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4'
                }`}>
                  {(activeTab === 'all' ? searchResults.categories.slice(0, 4) : searchResults.categories).map((cat) => (
                    <Card
                      key={cat.slug}
                      className="group cursor-pointer hover:shadow-lg transition-all bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-[#febd69]/30 card-hover-lift overflow-hidden rounded-xl"
                      onClick={() => goToCategory(cat.slug)}
                    >
                      <div className="h-24 bg-gradient-to-br from-slate-700 to-slate-900 relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-2 left-3 z-10">
                          <Badge className="bg-[#febd69] text-[#131921] text-[10px]">{cat.productCount} Products</Badge>
                        </div>
                      </div>
                      <CardContent className="p-3">
                        <h3 className="font-bold text-gray-900 dark:text-white text-sm group-hover:text-[#c7511f] transition-colors">
                          {cat.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">{cat.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Brands Section */}
            {(activeTab === 'all' || activeTab === 'brands') && searchResults.brands.length > 0 && (
              <section>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Building2 size={18} className="text-[#febd69]" />
                      Brands ({searchResults.brands.length})
                    </h2>
                  </div>
                )}
                <div className={`grid gap-3 ${
                  activeTab === 'brands'
                    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'
                }`}>
                  {(activeTab === 'all' ? searchResults.brands.slice(0, 6) : searchResults.brands).map((b) => (
                    <Card
                      key={b.slug}
                      className="group cursor-pointer hover:shadow-lg transition-all bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-[#febd69]/30 card-hover-lift"
                      onClick={() => goToBrand(b.slug)}
                    >
                      <CardContent className="p-4 text-center">
                        <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center group-hover:from-amber-50 group-hover:to-amber-100 dark:group-hover:from-amber-900/30 dark:group-hover:to-amber-800/30 transition-colors">
                          <Building2 size={20} className="text-gray-500 dark:text-gray-400 group-hover:text-[#febd69] transition-colors" />
                        </div>
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm group-hover:text-[#c7511f] transition-colors">
                          {b.name}
                        </h3>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">{b.productCount} product{b.productCount !== 1 ? 's' : ''}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Buying Guides Section */}
            {(activeTab === 'all' || activeTab === 'guides') && searchResults.guides.length > 0 && (
              <section>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <BookOpen size={18} className="text-[#febd69]" />
                      Buying Guides ({searchResults.guides.length})
                    </h2>
                  </div>
                )}
                <div className={`grid gap-4 ${
                  activeTab === 'guides'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-3'
                }`}>
                  {(activeTab === 'all' ? searchResults.guides.slice(0, 3) : searchResults.guides).map((guide) => (
                    <Card
                      key={guide.id}
                      className="group cursor-pointer hover:shadow-xl transition-all bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-[#febd69]/30 card-hover-lift overflow-hidden"
                      onClick={() => goToBuyingGuide(guide.slug)}
                    >
                      <div className="h-36 bg-gradient-to-br from-slate-800 to-slate-900 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                        <div className="absolute bottom-3 left-3 z-20 flex gap-2">
                          <Badge className="bg-[#febd69] text-[#131921] text-[10px] font-semibold uppercase tracking-wider">
                            {guide.guideType.replace('-', ' ')}
                          </Badge>
                        </div>
                        <div className="absolute top-3 right-3 z-20">
                          <Badge variant="secondary" className="bg-white/90 text-gray-700 text-[10px]">
                            <Clock size={10} className="mr-1" />
                            {guide.readingTime} min
                          </Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-bold text-gray-900 dark:text-white text-sm mb-1.5 group-hover:text-[#c7511f] transition-colors line-clamp-2">
                          {guide.title}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{guide.excerpt}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-[10px]">{guide.category}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Blog Posts Section */}
            {(activeTab === 'all' || activeTab === 'blog') && searchResults.blogs.length > 0 && (
              <section>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <FileText size={18} className="text-[#febd69]" />
                      Blog Posts ({searchResults.blogs.length})
                    </h2>
                  </div>
                )}
                <div className={`grid gap-4 ${
                  activeTab === 'blog'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2'
                }`}>
                  {(activeTab === 'all' ? searchResults.blogs.slice(0, 2) : searchResults.blogs).map((post) => (
                    <Card
                      key={post.id}
                      className="group cursor-pointer hover:shadow-xl transition-all bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-[#febd69]/30 card-hover-lift overflow-hidden"
                      onClick={() => goToBlogPost(post.slug)}
                    >
                      <div className="h-32 bg-gradient-to-br from-amber-800/80 to-amber-950 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                        <div className="absolute bottom-3 left-3 z-20">
                          <Badge className="bg-white/90 text-gray-700 text-[10px]">
                            <Clock size={10} className="mr-1" />
                            {post.readingTime} min read
                          </Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-[10px]">{post.category}</Badge>
                          <span className="text-[10px] text-gray-400">
                            {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-sm mb-1.5 group-hover:text-[#c7511f] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{post.excerpt}</p>
                        {post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {post.tags.slice(0, 3).map((tag) => (
                              <span key={tag} className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                                <Tag size={8} />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Related Topics */}
        {query.trim() && suggestedTags.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mt-6">
            <div className="flex items-center gap-2 mb-3">
              <Explore TopicsUp size={16} className="text-[#febd69]" />
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Related Topics</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleTagClick(tag)}
                  className="px-3 py-1.5 bg-gray-50 dark:bg-gray-700 hover:bg-[#febd69] hover:text-[#131921] text-gray-600 dark:text-gray-300 text-xs rounded-full border border-gray-200 dark:border-gray-600 hover:border-[#febd69] transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Browse All Categories */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mt-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Browse All Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Badge
                key={cat.slug}
                className="cursor-pointer bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-[#febd69] hover:text-[#131921] border border-gray-200 dark:border-gray-600 hover:border-[#febd69] transition-colors px-3 py-1.5 text-xs"
                onClick={() => goToCategory(cat.slug)}
              >
                {cat.name}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
