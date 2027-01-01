'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Package,
  FolderOpen,
  Building2,
  Link2,
  Lock,
  ChevronRight,
  Menu,
  X,
  Star,
  Loader2,
  Upload,
  ImagePlus,
  MessageSquare,
  Mail,
  MailOpen,
  Trash2,
  RefreshCw,
  AlertTriangle,
  BookOpen,
  Edit,
  Search,
  Plus,
  Copy,
  Wand2,
  Zap,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { useRouterStore, type SimplePage } from '@/lib/router';
import { useAdminAuth } from '@/lib/admin-auth';
import { useDataStore } from '@/lib/data-store';
import { getAffiliateLinkProps, getProductAffiliateUrl, getProductCustomAffiliateUrl, needsAmazonDestinationReview } from '@/lib/affiliate';
import type { Merchant } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AffiliateSettingsPage } from '@/components/views/AffiliateSettingsPage';

// ── Types ────────────────────────────────────────────────────────────────────

interface ProductItem {
  id: string;
  slug: string;
  title: string;
  image: string;
  gallery: string[];
  excerpt: string;
  category: string;
  categorySlug: string;
  subcategory: string;
  brand: string;
  brandSlug: string;
  features: Record<string, string>;
  pros: string[];
  cons: string[];
  rating: number;
  ratingBreakdown: Record<string, number>;
  asin: string;
  merchant: string;
  affiliateUrl: string;
  priceUrl: string;
  tags: string[];
  updatedAt: string;
  publishedAt: string;
  authorSlug: string;
  reviewStatus: string;
  bestFor: string[];
  summary: string;
  fullReview: string;
  whoIsItFor: string;
  whoShouldSkip: string;
  specifications: Record<string, string>;
  relatedProducts: string[];
  modelIdentifier?: string;
  researchSources?: { label: string; url: string; supports?: string; accessedAt?: string; sourceType?: 'manufacturer' | 'support' | 'independent' | 'retailer' }[];
  ratingMethod?: string;
}

function getAdminProductDestination(product: ProductItem): string {
  return getProductAffiliateUrl({
    merchant: product.merchant as Merchant,
    productId: product.asin || '',
    productTitle: product.title,
    customUrl: getProductCustomAffiliateUrl(product),
  });
}

interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
  featured: boolean;
}

interface BrandItem {
  slug: string;
  name: string;
  logo: string;
  description: string;
  founded?: string;
  headquarters?: string;
  website?: string;
  categories: string[];
  productCount: number;
}

interface AutoFetchResult {
  input: string;
  asin?: string;
  success: boolean;
  blocked?: boolean;
  source?: string;
  title?: string;
  brand?: string;
  image?: string;
  price?: string;
  rating?: number;
  ratingCount?: number;
  features?: string[];
  description?: string;
  overview?: string;
  whoIsItFor?: string;
  whoShouldSkip?: string;
  bestFor?: string[];
  pros?: string[];
  cons?: string[];
  categoryGuess?: string;
  warning?: string;
  error?: string;
}

type AdminTab = 'dashboard' | 'products' | 'categories' | 'brands' | 'affiliate' | 'messages' | 'blog';

const sidebarItems: { id: AdminTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Lock },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderOpen },
  { id: 'brands', label: 'Brands', icon: Building2 },
  { id: 'blog', label: 'Blog Posts', icon: BookOpen },
  { id: 'affiliate', label: 'Affiliate Settings', icon: Link2 },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
];

// Auth guard for admin sub-pages
function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isChecking, checkSession } = useAdminAuth();
  const navigate = useRouterStore((s) => s.navigate);

  useEffect(() => { checkSession(); }, [checkSession]);

  useEffect(() => {
    if (!isChecking && !isAuthenticated) {
      navigate({ page: 'admin' });
    }
  }, [isChecking, isAuthenticated, navigate]);

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

export function AdminProductsPage() {
  return <AdminAuthGuard><AdminShell activeTab="products" /></AdminAuthGuard>;
}

export function AdminCategoriesPage() {
  return <AdminAuthGuard><AdminShell activeTab="categories" /></AdminAuthGuard>;
}

export function AdminBrandsPage() {
  return <AdminAuthGuard><AdminShell activeTab="brands" /></AdminAuthGuard>;
}

export function AdminAffiliatePage() {
  return <AdminAuthGuard><AdminShell activeTab="affiliate" /></AdminAuthGuard>;
}

export function AdminMessagesPage() {
  return <AdminAuthGuard><AdminShell activeTab="messages" /></AdminAuthGuard>;
}

export function AdminBlogPage() {
  return <AdminAuthGuard><AdminShell activeTab="blog" /></AdminAuthGuard>;
}

function AdminShell({ activeTab }: { activeTab: AdminTab }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useRouterStore((s) => s.navigate);
  const goToPage = useRouterStore((s) => s.goToPage);

  const handleTabChange = (tab: AdminTab) => {
    const pageMap: Record<AdminTab, SimplePage> = {
      dashboard: 'admin',
      products: 'admin-products',
      categories: 'admin-categories',
      brands: 'admin-brands',
      affiliate: 'admin-affiliate',
      messages: 'admin-messages',
      blog: 'admin-blog',
    };
    goToPage(pageMap[tab]);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 bottom-0 w-64 bg-gray-900 border-r border-gray-800 z-50 transform transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center">
              <Lock size={16} className="text-amber-500" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Admin Panel</h2>
              <span className="text-[10px] text-gray-400">GearGeekz</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 hover:bg-gray-800 rounded" aria-label="Close sidebar">
            <X size={18} />
          </button>
        </div>
        <nav className="p-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'text-gray-300 hover:bg-gray-800 hover:text-white border border-transparent'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-amber-500' : ''} />
                {item.label}
                {isActive && <ChevronRight size={14} className="ml-auto text-amber-500" />}
              </button>
            );
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <Button variant="ghost" size="sm" className="w-full text-gray-300 hover:text-white" onClick={() => navigate({ page: 'home' })}>
            ← Back to Site
          </Button>
        </div>
      </aside>
      <div className="lg:ml-64">
        <header className="sticky top-0 z-30 bg-gray-900/95 backdrop-blur-sm border-b border-gray-800 px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 hover:bg-gray-800 rounded-lg" aria-label="Open sidebar">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">
              <Lock size={10} className="mr-1" />
              Admin
            </Badge>
            <h1 className="text-lg font-semibold capitalize">
              {activeTab === 'affiliate' ? 'Affiliate Settings' : activeTab === 'messages' ? 'Contact Messages' : activeTab}
            </h1>
          </div>
        </header>
        <div className="p-4 sm:p-6 lg:p-8">
          {activeTab === 'products' && <ProductsContent />}
          {activeTab === 'categories' && <CategoriesContent />}
          {activeTab === 'brands' && <BrandsContent />}
          {activeTab === 'affiliate' && (
            <div className="dark">
              <AffiliateSettingsPage />
            </div>
          )}
          {activeTab === 'messages' && <MessagesContent />}
          {activeTab === 'blog' && <BlogContent />}
        </div>
      </div>
    </div>
  );
}

// ── Skeleton Loaders ─────────────────────────────────────────────────────────

function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-4 bg-gray-800 rounded animate-pulse flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Products Content ─────────────────────────────────────────────────────────

function ProductsContent() {
  const navigate = useRouterStore((s) => s.navigate);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterBrand, setFilterBrand] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState<string | null>(null);
  // Re-fetch state (re-run auto-fetch on existing product to fill empty fields)
  const [refetching, setRefetching] = useState<string | null>(null);
  const [refetchResult, setRefetchResult] = useState<{ product: string; message: string; fields: string[] } | null>(null);
  const [refetchOverwrite, setRefetchOverwrite] = useState(false);

  // Bulk import state
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkBrand, setBulkBrand] = useState('');
  const [bulkMerchant, setBulkMerchant] = useState('amazon');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResults, setBulkResults] = useState<{ message: string; summary: { total: number; succeeded: number; failed: number }; results: { success: boolean; asin: string; title?: string; slug?: string; brandCreated?: boolean; categoryCreated?: boolean; error?: string }[] } | null>(null);
  // Auto-fetch state (2-step: fetch preview → review → import)
  const [bulkMode, setBulkMode] = useState<'quick' | 'autofetch'>('autofetch');
  const [autoFetchLoading, setAutoFetchLoading] = useState(false);
  const [autoFetchError, setAutoFetchError] = useState<string | null>(null);
  const [autoFetchPreview, setAutoFetchPreview] = useState<AutoFetchResult[]>([]);
  const [autoFetchEdited, setAutoFetchEdited] = useState<Record<number, { category?: string; brand?: string }>>({});
  const ITEMS_PER_PAGE = 20;

  const fetchData = useCallback(async () => {
    try {
      const [productsRes, categoriesRes, brandsRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/categories'),
        fetch('/api/brands'),
      ]);
      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products || []);
      }
      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        setCategories(data.categories || []);
      }
      if (brandsRes.ok) {
        const data = await brandsRes.json();
        setBrands(data.brands || []);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = products.filter((p) => {
    const matchesSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand.toLowerCase().includes(searchQuery.toLowerCase()) || p.asin.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || p.categorySlug === filterCategory;
    const matchesBrand = filterBrand === 'all' || p.brandSlug === filterBrand;
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'asin-review' ? needsAmazonDestinationReview(p) : p.reviewStatus === filterStatus);
    return matchesSearch && matchesCategory && matchesBrand && matchesStatus;
  });

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginated.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(paginated.map((p) => p.id)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await fetch('/api/products', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: deleteTarget.slug }) });
      fetchData();
      useDataStore.getState().invalidateProducts();
    } catch { /* */ }
    setDeleteTarget(null);
  };

  const handleDuplicate = async (product: ProductItem) => {
    setDuplicating(product.id);
    try {
      const categoryObj = categories.find((c) => c.slug === product.categorySlug);
      const brandObj = brands.find((b) => b.slug === product.brandSlug);
      const newSlug = `${product.slug}-copy`;
      // Check if slug already exists
      const existing = products.find(p => p.slug === newSlug);
      const finalSlug = existing ? `${product.slug}-copy-${Date.now().toString(36)}` : newSlug;

      const payload = {
        slug: finalSlug,
        title: `${product.title} (Copy)`,
        image: product.image,
        gallery: product.gallery,
        excerpt: product.excerpt,
        category: categoryObj?.name || product.category,
        categorySlug: product.categorySlug,
        subcategory: product.subcategory,
        brand: brandObj?.name || product.brand,
        brandSlug: product.brandSlug,
        features: product.features,
        pros: product.pros,
        cons: product.cons,
        rating: product.rating,
        ratingBreakdown: product.ratingBreakdown,
        asin: product.asin,
        merchant: product.merchant,
        affiliateUrl: product.affiliateUrl,
        priceUrl: product.priceUrl,
        tags: product.tags,
        authorSlug: product.authorSlug,
        reviewStatus: 'new',
        bestFor: product.bestFor,
        summary: product.summary,
        fullReview: product.fullReview,
        whoIsItFor: product.whoIsItFor,
        whoShouldSkip: product.whoShouldSkip,
        specifications: product.specifications,
        relatedProducts: product.relatedProducts,
        modelIdentifier: product.modelIdentifier ?? '',
        researchSources: product.researchSources ?? [],
        ratingMethod: product.ratingMethod ?? '',
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        fetchData();
        useDataStore.getState().invalidateProducts();
      }
    } catch (err) {
      console.error('Failed to duplicate product:', err);
    }
    setDuplicating(null);
  };

  // Re-fetch: re-run auto-fetch on an existing product to populate empty fields.
  // Calls /api/products/refetch which re-extracts from Amazon and PATCHes the product.
  const handleRefetch = async (product: ProductItem, overwrite = false) => {
    if (!product.asin) {
      setRefetchResult({ product: product.title, message: 'Product has no ASIN — cannot re-fetch from Amazon', fields: [] });
      return;
    }
    setRefetching(product.id);
    setRefetchResult(null);
    try {
      const res = await fetch('/api/products/refetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: product.slug, overwrite }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRefetchResult({ product: product.title, message: data.error || `Re-fetch failed (HTTP ${res.status})`, fields: [] });
      } else {
        setRefetchResult({
          product: product.title,
          message: data.message || 'Re-fetched successfully',
          fields: data.fieldsUpdated || [],
        });
        fetchData();
        useDataStore.getState().invalidateProducts();
        useDataStore.getState().invalidateBrands();
        useDataStore.getState().invalidateCategories();
      }
    } catch (err) {
      setRefetchResult({ product: product.title, message: err instanceof Error ? err.message : 'Network error', fields: [] });
    }
    setRefetching(null);
  };

  const handleBulkImport = async () => {
    if (!bulkInput.trim()) return;
    setBulkLoading(true);
    setBulkResults(null);
    try {
      const lines = bulkInput.trim().split('\n').filter(l => l.trim());
      const products = lines.map(line => ({ input: line.trim() }));
      const res = await fetch('/api/products/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products,
          defaultCategory: bulkCategory || undefined,
          defaultBrand: bulkBrand || undefined,
          defaultMerchant: bulkMerchant || 'amazon',
        }),
      });
      const data = await res.json();
      setBulkResults(data);
      if (data.summary?.succeeded > 0) {
        fetchData();
        useDataStore.getState().invalidateProducts();
        // Auto-close the modal shortly after a successful import so the products
        // table (which was covered by the modal backdrop) becomes interactive again.
        setTimeout(() => {
          setShowBulkImport(false);
          setBulkInput('');
          setBulkResults(null);
        }, 2500);
      }
    } catch (err) {
      setBulkResults({ message: 'Import failed', summary: { total: 0, succeeded: 0, failed: 1 }, results: [{ success: false, asin: '', error: err instanceof Error ? err.message : 'Network error' }] });
    }
    setBulkLoading(false);
  };

  // Step 1: Auto-fetch product details from Amazon using the page_reader skill
  const handleAutoFetch = async () => {
    if (!bulkInput.trim()) return;
    setAutoFetchLoading(true);
    setAutoFetchError(null);
    setAutoFetchPreview([]);
    setAutoFetchEdited({});
    try {
      const inputs = bulkInput.trim().split('\n').map(l => l.trim()).filter(Boolean);
      const res = await fetch('/api/products/auto-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAutoFetchError(data.error || `Auto-fetch failed (HTTP ${res.status})`);
      } else {
        setAutoFetchPreview(data.results || []);
        if (data.summary?.failed > 0 && data.summary?.succeeded === 0) {
          setAutoFetchError('All fetches failed. Amazon may be blocking automated requests — try fewer URLs or check the ASINs.');
        }
      }
    } catch (err) {
      setAutoFetchError(err instanceof Error ? err.message : 'Network error during auto-fetch');
    }
    setAutoFetchLoading(false);
  };

  // Step 2: Commit the auto-fetched (and possibly edited) products to the database
  const handleAutoFetchImport = async () => {
    const successful = autoFetchPreview.filter(r => r.success);
    if (successful.length === 0) return;
    setBulkLoading(true);
    setBulkResults(null);
    try {
      const products = successful.map((r, idx) => {
        const edits = autoFetchEdited[idx] || {};
        return {
          input: r.input,
          asin: r.asin,
          title: r.title,
          brand: edits.brand || r.brand || bulkBrand || undefined,
          image: r.image,
          rating: r.rating,
          ratingCount: r.ratingCount,
          price: r.price,
          features: r.features,
          description: r.description,
          overview: r.overview,
          whoIsItFor: r.whoIsItFor,
          whoShouldSkip: r.whoShouldSkip,
          bestFor: r.bestFor,
          pros: r.pros,
          cons: r.cons,
          categoryGuess: r.categoryGuess,
          category: edits.category || bulkCategory || undefined,
          merchant: bulkMerchant || 'amazon',
        };
      });
      const res = await fetch('/api/products/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products, defaultMerchant: bulkMerchant || 'amazon' }),
      });
      const data = await res.json();
      setBulkResults(data);
      setAutoFetchPreview([]);
      setAutoFetchEdited({});
      setBulkInput('');
      if (data.summary?.succeeded > 0) {
        fetchData();
        useDataStore.getState().invalidateProducts();
        useDataStore.getState().invalidateBrands();
        useDataStore.getState().invalidateCategories();
        // Auto-close the modal shortly after a successful import so the products
        // table (which was covered by the modal backdrop) becomes interactive again.
        setTimeout(() => {
          setShowBulkImport(false);
          setBulkResults(null);
        }, 3000);
      }
    } catch (err) {
      setBulkResults({ message: 'Import failed', summary: { total: 0, succeeded: 0, failed: 1 }, results: [{ success: false, asin: '', error: err instanceof Error ? err.message : 'Network error' }] });
    }
    setBulkLoading(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-10 w-48 bg-gray-800 rounded-lg animate-pulse" />
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
        </div>
        <Card className="bg-gray-900 border-gray-800 overflow-hidden">
          <TableSkeleton rows={6} cols={8} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <input type="text" placeholder="Search products..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-amber-500 w-48" />
          <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500">
            <option value="all">All Categories</option>
            {categories.map((c) => (<option key={c.slug} value={c.slug}>{c.name}</option>))}
          </select>
          <select value={filterBrand} onChange={(e) => { setFilterBrand(e.target.value); setCurrentPage(1); }} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500">
            <option value="all">All Brands</option>
            {brands.map((b) => (<option key={b.slug} value={b.slug}>{b.name}</option>))}
          </select>
          <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500">
            <option value="all">All Status</option>
            <option value="verified">Verified</option>
            <option value="updated">Updated</option>
            <option value="new">New</option>
            <option value="asin-review">Needs Amazon destination review</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => { setEditingProduct(null); setShowForm(true); }} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">
            <Package size={16} className="mr-1.5" /> Add Product
          </Button>
          <Button onClick={() => { setShowBulkImport(true); setBulkResults(null); }} variant="outline" className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10 font-medium">
            <Upload size={16} className="mr-1.5" /> Bulk Import
          </Button>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <span className="text-sm text-amber-400">{selectedIds.size} selected</span>
          <Button variant="destructive" size="sm" onClick={() => setSelectedIds(new Set())}>Delete Selected</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-gray-400">Clear</Button>
        </div>
      )}

      {/* Re-fetch mode toggle + result banner */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 bg-gray-900/60 border border-gray-800 rounded-lg">
        <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={refetchOverwrite}
            onChange={(e) => setRefetchOverwrite(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-gray-600 bg-gray-800 text-green-500 focus:ring-green-500/40"
          />
          <RefreshCw size={12} className={refetchOverwrite ? 'text-green-400' : 'text-gray-500'} />
          <span className={refetchOverwrite ? 'text-green-400' : ''}>
            Re-fetch mode: <span className="font-medium">{refetchOverwrite ? 'Overwrite ALL fields' : 'Fill empty fields only'}</span>
          </span>
          <span className="text-gray-600 hidden sm:inline">·</span>
          <span className="text-gray-600 hidden sm:inline">Click the ⟳ icon on any product row to re-extract from Amazon</span>
        </label>
        {refetchResult && (
          <div className={`flex items-start gap-2 text-xs px-3 py-2 rounded border ${refetchResult.fields.length > 0 ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-red-500/10 border-red-500/30 text-red-300'} sm:ml-auto`}>
            {refetchResult.fields.length > 0 ? <CheckCircle2 size={13} className="mt-0.5 shrink-0" /> : <AlertTriangle size={13} className="mt-0.5 shrink-0" />}
            <div className="min-w-0">
              <div className="font-medium truncate">{refetchResult.product}</div>
              <div>{refetchResult.message}</div>
              {refetchResult.fields.length > 0 && (
                <div className="text-[10px] text-gray-400 mt-0.5">Updated: {refetchResult.fields.join(', ')}</div>
              )}
            </div>
            <button onClick={() => setRefetchResult(null)} className="text-gray-500 hover:text-white ml-1 shrink-0"><X size={12} /></button>
          </div>
        )}
      </div>

      <Card className="bg-gray-900 border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900/50">
                <th className="text-left py-3 px-4 text-gray-300 font-medium"><input type="checkbox" checked={paginated.length > 0 && selectedIds.size === paginated.length} onChange={toggleSelectAll} className="rounded border-gray-600 bg-gray-800" /></th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Image</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Title</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Category</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Brand</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Rating</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Merchant</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Effective destination</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={10} className="py-8 text-center text-gray-400">No products found. Seed the database or add a product.</td></tr>
              ) : (
                paginated.map((product, idx) => (
                  <tr key={product.id} className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${idx % 2 === 0 ? 'bg-gray-900/30' : ''} ${selectedIds.has(product.id) ? 'bg-amber-500/5' : ''}`}>
                    <td className="py-2.5 px-4"><input type="checkbox" checked={selectedIds.has(product.id)} onChange={() => toggleSelect(product.id)} className="rounded border-gray-600 bg-gray-800" /></td>
                    <td className="py-2.5 px-4"><div className="w-10 h-10 rounded bg-gray-800 overflow-hidden">{product.image ? <img src={product.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Package size={16} className="text-gray-400" /></div>}</div></td>
                    <td className="py-2.5 px-4"><button onClick={() => navigate({ page: 'product', slug: product.slug })} className="text-white font-medium hover:text-amber-400 transition-colors text-left max-w-[200px] truncate block">{product.title}</button><span className="text-xs text-gray-400 font-mono">{product.asin}</span></td>
                    <td className="py-2.5 px-4 text-gray-400">{product.category}</td>
                    <td className="py-2.5 px-4 text-gray-400">{product.brand}</td>
                    <td className="py-2.5 px-4">{product.rating > 0 && product.ratingMethod?.trim() ? <div className="flex items-center gap-1"><Star size={12} className="text-amber-500 fill-amber-500" /><span className="text-white">{product.rating}</span></div> : <span className="text-gray-500" title="No documented rating methodology">Not rated</span>}</td>
                    <td className="py-2.5 px-4"><Badge variant="outline" className="text-[10px] border-gray-600 text-gray-300 capitalize">{product.merchant}</Badge>{(product.affiliateUrl || product.priceUrl) && <div className="mt-0.5"><Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400">Custom Link</Badge></div>}</td>
                    <td className="py-2.5 px-4">
                      {(() => {
                        const destination = getAdminProductDestination(product);
                        const needsReview = needsAmazonDestinationReview(product);
                        const linkProps = getAffiliateLinkProps(destination);
                        return (
                          <div className="min-w-[150px]">
                            <a {...linkProps} href={destination} target="_blank" className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 hover:underline">
                              {needsReview ? 'Review Amazon search' : 'Open retailer destination'}
                              <ExternalLink size={11} />
                            </a>
                            <div className={`mt-1 text-[10px] ${needsReview ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {needsReview ? 'Exact product link not confirmed' : 'Resolved destination'}
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-4"><Badge variant="outline" className={`text-[10px] ${product.reviewStatus === 'verified' ? 'border-green-500/30 text-green-400' : product.reviewStatus === 'updated' ? 'border-amber-500/30 text-amber-400' : 'border-blue-500/30 text-blue-400'}`}>{product.reviewStatus}</Badge>{needsAmazonDestinationReview(product) && <div className="mt-1"><Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400">Needs destination review</Badge></div>}</td>
                    <td className="py-2.5 px-4"><div className="flex items-center gap-1"><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-amber-400" onClick={() => { setEditingProduct(product); setShowForm(true); }}>Edit</Button><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-green-400" onClick={() => handleRefetch(product, refetchOverwrite)} disabled={refetching === product.id} title={refetchOverwrite ? "Re-fetch from Amazon (overwrite ALL fields)" : "Re-fetch from Amazon (fill empty fields only)"}>{refetching === product.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}</Button><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-blue-400" onClick={() => handleDuplicate(product)} disabled={duplicating === product.id}>{duplicating === product.id ? <Loader2 size={12} className="animate-spin" /> : <Copy size={12} />}</Button><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-red-400" onClick={() => setDeleteTarget(product)}>Delete</Button></div></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
          <span className="text-sm text-gray-400">Showing {filtered.length > 0 ? ((currentPage - 1) * ITEMS_PER_PAGE) + 1 : 0}–{Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} className="border-gray-600 text-gray-300">Prev</Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
              <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" onClick={() => setCurrentPage(page)} className={currentPage === page ? 'bg-amber-500 text-black' : 'border-gray-600 text-gray-300'}>{page}</Button>
            ))}
            <Button variant="outline" size="sm" disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(currentPage + 1)} className="border-gray-600 text-gray-300">Next</Button>
          </div>
        </div>
      </Card>

      {showForm && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          brands={brands}
          onClose={() => { setShowForm(false); setEditingProduct(null); }}
          saving={saving}
          setSaving={setSaving}
          onSaved={fetchData}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-white mb-2">Delete Product</h3>
            <p className="text-gray-400 text-sm mb-4">Are you sure you want to delete &quot;{deleteTarget.title}&quot;?</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} className="border-gray-600 text-gray-300">Cancel</Button>
              <Button variant="destructive" onClick={handleDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}

      {showBulkImport && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Upload size={20} className="text-amber-500" /> Bulk Import Products
              </h3>
              <button onClick={() => { setShowBulkImport(false); setBulkInput(''); setBulkResults(null); setAutoFetchPreview([]); setAutoFetchError(null); }} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>

            <div className="space-y-4">
              {/* Mode toggle */}
              <div className="flex gap-2 p-1 bg-gray-800/50 rounded-lg border border-gray-700">
                <button
                  onClick={() => { setBulkMode('autofetch'); setBulkResults(null); setAutoFetchPreview([]); setAutoFetchError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${bulkMode === 'autofetch' ? 'bg-amber-500 text-black' : 'text-gray-300 hover:bg-gray-700/50'}`}
                >
                  <Wand2 size={15} /> Auto-Fetch (Recommended)
                </button>
                <button
                  onClick={() => { setBulkMode('quick'); setBulkResults(null); setAutoFetchPreview([]); setAutoFetchError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${bulkMode === 'quick' ? 'bg-gray-200 text-black' : 'text-gray-300 hover:bg-gray-700/50'}`}
                >
                  <Zap size={15} /> Quick Import
                </button>
              </div>

              {bulkMode === 'autofetch' && (
                <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                  <p className="text-xs text-amber-300 flex items-start gap-2">
                    <Wand2 size={14} className="shrink-0 mt-0.5" />
                    <span><strong className="font-semibold">Auto-Fetch mode:</strong> Paste Amazon URLs or ASINs below, click &quot;Fetch Details&quot;, and the system will automatically extract the title, brand, image, price, rating, features, and description from each Amazon product page. You can review &amp; tweak before importing — no manual field entry needed.</span>
                  </p>
                </div>
              )}

              {bulkMode === 'quick' && (
                <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
                  <p className="text-xs text-blue-300 flex items-start gap-2">
                    <Zap size={14} className="shrink-0 mt-0.5" />
                    <span><strong className="font-semibold">Quick Import mode:</strong> Creates lightweight stub products from ASINs only (no page scraping). Faster but you&apos;ll need to fill in details manually afterwards. Good when Amazon pages are blocked.</span>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Amazon URLs or ASINs</label>
                <p className="text-xs text-gray-400 mb-2">Paste one URL or ASIN per line. Supports Amazon /dp/ and /gp/product/ URLs, or plain ASINs like B08V8HS2Z4. {bulkMode === 'autofetch' && 'Max 20 per batch for auto-fetch.'}</p>
                <textarea
                  value={bulkInput}
                  onChange={e => setBulkInput(e.target.value)}
                  placeholder={"https://www.amazon.com/dp/B08V8HS2Z4\nhttps://www.amazon.com/gp/product/B09V3KXJPB\nB08N5WRWNW"}
                  rows={7}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 font-mono"
                  disabled={bulkLoading || autoFetchLoading}
                />
                {bulkInput.trim() && (
                  <p className="text-xs text-gray-400 mt-1">{bulkInput.trim().split('\n').filter(l => l.trim()).length} items detected</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Default Category</label>
                  <select value={bulkCategory} onChange={e => setBulkCategory(e.target.value)} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" disabled={bulkLoading || autoFetchLoading}>
                    <option value="">— Auto / None —</option>
                    {categories.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Default Brand</label>
                  <input
                    type="text"
                    value={bulkBrand}
                    onChange={e => setBulkBrand(e.target.value)}
                    placeholder="Auto-detect from page"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500"
                    disabled={bulkLoading || autoFetchLoading}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Merchant</label>
                  <select value={bulkMerchant} onChange={e => setBulkMerchant(e.target.value)} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" disabled={bulkLoading || autoFetchLoading}>
                    <option value="amazon">Amazon</option>
                    <option value="walmart">Walmart</option>
                    <option value="bestbuy">Best Buy</option>
                    <option value="target">Target</option>
                    <option value="rei">REI</option>
                    <option value="bhphoto">B&amp;H Photo</option>
                  </select>
                </div>
              </div>

              {/* Auto-fetch error */}
              {autoFetchError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-sm text-red-400 flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>{autoFetchError}</span>
                  </p>
                </div>
              )}

              {/* Auto-fetch preview results */}
              {bulkMode === 'autofetch' && autoFetchPreview.length > 0 && (
                <div className="border border-gray-700 rounded-lg overflow-hidden">
                  <div className="bg-gray-800/50 px-3 py-2 border-b border-gray-700 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-300">Fetched Products ({autoFetchPreview.filter(r => r.success).length}/{autoFetchPreview.length} successful)</span>
                    <span className="text-xs text-gray-400">Review &amp; edit category/brand before importing</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-800">
                    {autoFetchPreview.map((r, idx) => (
                      <div key={idx} className={`p-3 ${r.success ? 'bg-gray-900/40' : 'bg-red-500/5'}`}>
                        {r.success ? (
                          <div className="space-y-2">
                            <div className="flex items-start gap-3">
                              {r.image && (
                                <div className="w-14 h-14 rounded bg-gray-800 overflow-hidden shrink-0 border border-gray-700">
                                  <img src={r.image} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0.3'; }} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                  {r.blocked ? (
                                    <AlertTriangle size={13} className="text-amber-500 shrink-0" />
                                  ) : (
                                    <CheckCircle2 size={13} className="text-green-500 shrink-0" />
                                  )}
                                  <span className="text-xs font-mono text-gray-400">{r.asin}</span>
                                  {r.blocked && <Badge variant="outline" className="text-[9px] border-amber-500/40 text-amber-400">AI-reconstructed</Badge>}
                                  {r.source && !r.blocked && <Badge variant="outline" className="text-[9px] border-blue-500/30 text-blue-400">{r.source}</Badge>}
                                  {r.price && <Badge variant="outline" className="text-[9px] border-green-500/30 text-green-400">${r.price}</Badge>}
                                  {r.rating != null && r.rating > 0 && (
                                    <span className="text-[10px] text-amber-400 flex items-center gap-0.5">
                                      <Star size={9} className="fill-amber-500 text-amber-500" /> {r.rating}
                                      {r.ratingCount ? ` (${r.ratingCount.toLocaleString()})` : ''}
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-white truncate">{r.title || 'Untitled'}</p>
                                {r.brand && <p className="text-xs text-gray-400">Brand: {r.brand}</p>}
                                {r.categoryGuess && <p className="text-[11px] text-gray-500">Category hint: {r.categoryGuess}</p>}
                                {r.features && r.features.length > 0 && (
                                  <ul className="text-[11px] text-gray-400 mt-1 space-y-0.5 list-disc list-inside">
                                    {r.features.slice(0, 3).map((f, i) => <li key={i} className="truncate">{f}</li>)}
                                    {r.features.length > 3 && <li className="text-gray-500">+{r.features.length - 3} more</li>}
                                  </ul>
                                )}
                                {/* Editorial fields preview */}
                                {((r.pros && r.pros.length > 0) || (r.cons && r.cons.length > 0) || (r.bestFor && r.bestFor.length > 0)) && (
                                  <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                                    {r.pros && r.pros.length > 0 && (
                                      <div className="bg-green-500/5 border border-green-500/20 rounded px-1.5 py-1">
                                        <div className="text-green-400 font-medium mb-0.5">Pros ({r.pros.length})</div>
                                        <div className="text-gray-400 truncate">{r.pros[0]}{r.pros.length > 1 ? ` +${r.pros.length - 1} more` : ''}</div>
                                      </div>
                                    )}
                                    {r.cons && r.cons.length > 0 && (
                                      <div className="bg-red-500/5 border border-red-500/20 rounded px-1.5 py-1">
                                        <div className="text-red-400 font-medium mb-0.5">Cons ({r.cons.length})</div>
                                        <div className="text-gray-400 truncate">{r.cons[0]}{r.cons.length > 1 ? ` +${r.cons.length - 1} more` : ''}</div>
                                      </div>
                                    )}
                                    {r.bestFor && r.bestFor.length > 0 && (
                                      <div className="bg-blue-500/5 border border-blue-500/20 rounded px-1.5 py-1 col-span-2">
                                        <div className="text-blue-400 font-medium mb-0.5">Best For</div>
                                        <div className="flex flex-wrap gap-1">
                                          {r.bestFor.slice(0, 4).map((b, i) => (
                                            <span key={i} className="text-gray-300 bg-gray-800/60 rounded px-1">{b}</span>
                                          ))}
                                          {r.bestFor.length > 4 && <span className="text-gray-500">+{r.bestFor.length - 4}</span>}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                                {r.whoIsItFor && (
                                  <p className="text-[10px] text-gray-400 mt-1.5 bg-gray-800/40 border border-gray-700/50 rounded px-2 py-1">
                                    <span className="text-amber-400 font-medium">For:</span> {r.whoIsItFor.slice(0, 120)}{r.whoIsItFor.length > 120 ? '…' : ''}
                                  </p>
                                )}
                                {r.whoShouldSkip && (
                                  <p className="text-[10px] text-gray-400 mt-1 bg-gray-800/40 border border-gray-700/50 rounded px-2 py-1">
                                    <span className="text-red-400 font-medium">Skip:</span> {r.whoShouldSkip.slice(0, 120)}{r.whoShouldSkip.length > 120 ? '…' : ''}
                                  </p>
                                )}
                                {r.overview && (
                                  <p className="text-[10px] text-gray-500 mt-1 italic">
                                    Overview: {r.overview.slice(0, 140)}{r.overview.length > 140 ? '…' : ''}
                                  </p>
                                )}
                                {r.warning && (
                                  <p className="text-[11px] text-amber-400 mt-1 bg-amber-500/10 border border-amber-500/20 rounded px-2 py-1">
                                    ⚠ {r.warning}
                                  </p>
                                )}
                              </div>
                              <a href={`https://www.amazon.com/dp/${r.asin}`} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-amber-400 shrink-0" title="Open on Amazon">
                                <ExternalLink size={13} />
                              </a>
                            </div>
                            {/* Editable category/brand overrides */}
                            <div className="grid grid-cols-2 gap-2 ml-[68px]">
                              <select
                                value={autoFetchEdited[idx]?.category ?? ''}
                                onChange={e => setAutoFetchEdited(prev => ({ ...prev, [idx]: { ...prev[idx], category: e.target.value } }))}
                                className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-amber-500"
                              >
                                <option value="">{r.categoryGuess || 'Auto category'}</option>
                                {categories.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
                              </select>
                              <input
                                type="text"
                                value={autoFetchEdited[idx]?.brand ?? ''}
                                onChange={e => setAutoFetchEdited(prev => ({ ...prev, [idx]: { ...prev[idx], brand: e.target.value } }))}
                                placeholder={r.brand || 'Brand'}
                                className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-xs">
                            <AlertTriangle size={13} className="text-red-400 shrink-0" />
                            <span className="font-mono text-gray-400">{r.input}</span>
                            <span className="text-red-400 ml-auto">{r.error}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center gap-3 pt-2 flex-wrap">
                {bulkMode === 'autofetch' && autoFetchPreview.length === 0 && (
                  <Button onClick={handleAutoFetch} disabled={autoFetchLoading || !bulkInput.trim()} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">
                    {autoFetchLoading ? <><Loader2 size={16} className="mr-1.5 animate-spin" /> Fetching...</> : <><Wand2 size={16} className="mr-1.5" /> Fetch Details</>}
                  </Button>
                )}
                {bulkMode === 'autofetch' && autoFetchPreview.length > 0 && autoFetchPreview.some(r => r.success) && (
                  <Button onClick={handleAutoFetchImport} disabled={bulkLoading} className="bg-green-600 hover:bg-green-500 text-white font-medium">
                    {bulkLoading ? <><Loader2 size={16} className="mr-1.5 animate-spin" /> Importing...</> : <><Upload size={16} className="mr-1.5" /> Import {autoFetchPreview.filter(r => r.success).length} Products</>}
                  </Button>
                )}
                {bulkMode === 'autofetch' && autoFetchPreview.length > 0 && (
                  <Button variant="outline" onClick={() => { setAutoFetchPreview([]); setAutoFetchError(null); }} className="border-gray-600 text-gray-300" disabled={bulkLoading}>
                    <RefreshCw size={14} className="mr-1.5" /> Reset &amp; Refetch
                  </Button>
                )}
                {bulkMode === 'quick' && (
                  <Button onClick={handleBulkImport} disabled={bulkLoading || !bulkInput.trim()} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">
                    {bulkLoading ? <><Loader2 size={16} className="mr-1.5 animate-spin" /> Importing...</> : <><Zap size={16} className="mr-1.5" /> Quick Import</>}
                  </Button>
                )}
                <Button variant="outline" onClick={() => { setShowBulkImport(false); setBulkInput(''); setBulkResults(null); setAutoFetchPreview([]); setAutoFetchError(null); }} className="border-gray-600 text-gray-300">Close</Button>
              </div>

              {bulkResults && (
                <div className="mt-4 space-y-3">
                  <div className={`p-3 rounded-lg ${bulkResults.summary.failed === 0 ? 'bg-green-500/10 border border-green-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
                    <p className={`text-sm font-medium ${bulkResults.summary.failed === 0 ? 'text-green-400' : 'text-amber-400'}`}>{bulkResults.message}</p>
                    {bulkResults.results.some(r => r.brandCreated || r.categoryCreated) && (
                      <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                        <Plus size={10} /> Auto-created {bulkResults.results.filter(r => r.brandCreated).length} brand(s) and {bulkResults.results.filter(r => r.categoryCreated).length} category(ies) that didn&apos;t exist yet.
                      </p>
                    )}
                  </div>
                  {bulkResults.results.length > 0 && (
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {bulkResults.results.map((r, i) => (
                        <div key={i} className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded ${r.success ? 'bg-green-500/5 text-green-400' : 'bg-red-500/5 text-red-400'}`}>
                          <span className="font-mono">{r.asin}</span>
                          {r.title && <span className="text-gray-400 truncate flex-1">{r.title}</span>}
                          {r.success && r.brandCreated && <Badge variant="outline" className="text-[9px] border-blue-500/30 text-blue-400 shrink-0">+Brand</Badge>}
                          {r.success && r.categoryCreated && <Badge variant="outline" className="text-[9px] border-purple-500/30 text-purple-400 shrink-0">+Category</Badge>}
                          {!r.success && r.error && <span className="text-red-400 ml-auto">{r.error}</span>}
                          {r.success && r.slug && <span className="text-green-500 ml-auto shrink-0">✓ {r.slug}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  {bulkResults.summary?.succeeded > 0 && (
                    <p className="text-[11px] text-gray-400 text-center">Modal will close automatically in a moment… (products table refreshed)</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Product Form Modal ───────────────────────────────────────────────────────

function ProductFormModal({ product, categories, brands, onClose, saving, setSaving, onSaved }: {
  product: ProductItem | null;
  categories: CategoryItem[];
  brands: BrandItem[];
  onClose: () => void;
  saving: boolean;
  setSaving: (v: boolean) => void;
  onSaved: () => void;
}) {
  const isEdit = !!product;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: product?.title ?? '', slug: product?.slug ?? '', categorySlug: product?.categorySlug ?? '',
    brandSlug: product?.brandSlug ?? '', merchant: product?.merchant ?? 'amazon', asin: product?.asin ?? '',
    affiliateUrl: product?.affiliateUrl ?? '', priceUrl: product?.priceUrl ?? '',
    excerpt: product?.excerpt ?? '', summary: product?.summary ?? '', fullReview: product?.fullReview ?? '',
    whoIsItFor: product?.whoIsItFor ?? '', whoShouldSkip: product?.whoShouldSkip ?? '',
    rating: product?.rating ?? 0, bestFor: product?.bestFor?.join(', ') ?? '',
    pros: product?.pros?.join('\n') ?? '', cons: product?.cons?.join('\n') ?? '',
    tags: product?.tags?.join(', ') ?? '', reviewStatus: product?.reviewStatus ?? 'new',
    authorSlug: product?.authorSlug ?? 'alex-rivera',
    ratingMethod: product?.ratingMethod ?? '',
    modelIdentifier: product?.modelIdentifier ?? '',
    researchSources: product?.researchSources?.map((source) => [source.label, source.url, source.supports ?? '', source.accessedAt ?? '', source.sourceType ?? ''].join(' | ')).join('\n') ?? '',
  });
  const [features, setFeatures] = useState<Record<string, string>>(product?.features ?? {});
  const [specifications, setSpecifications] = useState<Record<string, string>>(product?.specifications ?? {});
  const [newFeatureKey, setNewFeatureKey] = useState('');
  const [newFeatureValue, setNewFeatureValue] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  // Image upload state
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState(product?.image || '');
  const [galleryImages, setGalleryImages] = useState<string[]>(product?.gallery || []);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [galleryUploadError, setGalleryUploadError] = useState<string | null>(null);

  const handleTitleChange = (title: string) => {
    setForm((f) => ({ ...f, title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }));
  };

  const addFeature = () => { if (newFeatureKey.trim()) { setFeatures((f) => ({ ...f, [newFeatureKey.trim()]: newFeatureValue.trim() })); setNewFeatureKey(''); setNewFeatureValue(''); } };
  const removeFeature = (key: string) => { setFeatures((f) => { const n = { ...f }; delete n[key]; return n; }); };
  const addSpec = () => { if (newSpecKey.trim()) { setSpecifications((s) => ({ ...s, [newSpecKey.trim()]: newSpecValue.trim() })); setNewSpecKey(''); setNewSpecValue(''); } };
  const removeSpec = (key: string) => { setSpecifications((s) => { const n = { ...s }; delete n[key]; return n; }); };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        setImagePreview(data.url);
      } else {
        setUploadError(data.error || `Upload failed (HTTP ${res.status}). Supported: JPG, PNG, WebP, GIF. Max 3 MB.`);
      }
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadError(err instanceof Error ? err.message : 'Network error during upload');
    } finally {
      setUploading(false);
      // Reset the input so the same file can be re-selected after an error
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setGalleryUploading(true);
    setGalleryUploadError(null);
    try {
      const newUrls: string[] = [];
      const errors: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('file', files[i]);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          newUrls.push(data.url);
        } else {
          errors.push(`${files[i].name}: ${data.error || `HTTP ${res.status}`}`);
        }
      }
      if (newUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...newUrls]);
      }
      if (errors.length > 0) {
        setGalleryUploadError(errors.join(' | '));
      }
    } catch (err) {
      console.error('Gallery upload failed:', err);
      setGalleryUploadError(err instanceof Error ? err.message : 'Network error during gallery upload');
    } finally {
      setGalleryUploading(false);
      e.target.value = '';
    }
  };

  const removeGalleryImage = (idx: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    setSaving(true);
    setSaveError(null);

    // Build the payload with proper field formatting for the API
    const bestForArray = form.bestFor.split(',').map((s) => s.trim()).filter(Boolean);
    const prosArray = form.pros.split('\n').map((s) => s.trim()).filter(Boolean);
    const consArray = form.cons.split('\n').map((s) => s.trim()).filter(Boolean);
    const tagsArray = form.tags.split(',').map((s) => s.trim()).filter(Boolean);
    const researchLines = form.researchSources.split('\n').map((line) => line.trim()).filter(Boolean);
    if (researchLines.some((line) => {
      const parts = line.split('|').map((part) => part.trim());
      return parts.length < 2 || !parts[0] || !parts[1] || (parts[4] && !['manufacturer', 'support', 'independent', 'retailer'].includes(parts[4]));
    })) {
      setSaveError('Each research source line must include a label and HTTPS URL. Optional columns: claim supported | YYYY-MM-DD | manufacturer/support/independent/retailer.');
      setSaving(false);
      return;
    }

    // Find the category and brand names from slugs
    const categoryObj = categories.find((c) => c.slug === form.categorySlug);
    const brandObj = brands.find((b) => b.slug === form.brandSlug);

    const payload = {
      slug: form.slug,
      title: form.title,
      image: imagePreview || '/images/placeholder.jpg',
      gallery: galleryImages,
      excerpt: form.excerpt,
      category: categoryObj?.name || form.categorySlug,
      categorySlug: form.categorySlug,
      subcategory: '',
      brand: brandObj?.name || form.brandSlug,
      brandSlug: form.brandSlug,
      features: features,
      pros: prosArray,
      cons: consArray,
      rating: Number(form.rating),
      ratingBreakdown: product?.ratingBreakdown || {},
      asin: form.asin,
      merchant: form.merchant,
      affiliateUrl: form.affiliateUrl,
      priceUrl: form.priceUrl,
      tags: tagsArray,
      authorSlug: form.authorSlug,
      reviewStatus: form.reviewStatus,
      bestFor: bestForArray,
      summary: form.summary,
      fullReview: form.fullReview,
      whoIsItFor: form.whoIsItFor,
      whoShouldSkip: form.whoShouldSkip,
      specifications: specifications,
      relatedProducts: product?.relatedProducts || [],
      modelIdentifier: form.modelIdentifier.trim(),
      ratingMethod: form.ratingMethod.trim(),
      researchSources: form.researchSources.split('\n').map((line) => line.split('|').map((part) => part.trim())).filter((parts) => parts.length >= 2 && parts[0] && parts[1]).map((parts) => ({ label: parts[0], url: parts[1], supports: parts[2] || '', accessedAt: parts[3] || '', sourceType: parts[4] || undefined })),
    };

    try {
      let res: Response;
      if (isEdit && product) {
        res = await fetch('/api/products', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, slug: product.slug }),
        });
      } else {
        res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSaveError(data.error || `Failed to save product (HTTP ${res.status})`);
        setSaving(false);
        return;
      }
      onSaved();
      onClose();
    } catch (err) {
      setSaveError('Network error — the server may still be starting up, please try again in a moment');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-3xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-gray-800 sticky top-0 bg-gray-900 rounded-t-xl z-10">
          <h3 className="text-lg font-semibold text-white">{isEdit ? 'Edit Product' : 'Add New Product'}</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded" aria-label="Close"><X size={20} className="text-gray-400" /></button>
        </div>
        <div className="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Basic Information</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2"><label className="text-xs text-gray-300 mb-1 block">Title</label><input type="text" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Slug</label><input type="text" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">ASIN / Product ID</label><input type="text" value={form.asin} onChange={(e) => setForm((f) => ({ ...f, asin: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Category</label><select value={form.categorySlug} onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"><option value="">Select category</option>{categories.map((c) => (<option key={c.slug} value={c.slug}>{c.name}</option>))}</select></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Brand</label><select value={form.brandSlug} onChange={(e) => setForm((f) => ({ ...f, brandSlug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"><option value="">Select brand</option>{brands.map((b) => (<option key={b.slug} value={b.slug}>{b.name}</option>))}</select></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Merchant</label><select value={form.merchant} onChange={(e) => setForm((f) => ({ ...f, merchant: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"><option value="amazon">Amazon</option><option value="walmart">Walmart</option><option value="bestbuy">Best Buy</option><option value="target">Target</option><option value="rei">REI</option><option value="bhphoto">B&H Photo</option></select></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Rating (0-5; requires documented methodology)</label><input type="number" min={0} max={5} step={0.1} value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: parseFloat(e.target.value) || 0 }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2"><Link2 size={14} /> Affiliate Links</h4>
            <p className="text-xs text-gray-400 mb-3">Override the auto-generated affiliate URLs. If left empty, URLs are generated from ASIN + Merchant + Affiliate Settings.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2"><label className="text-xs text-gray-300 mb-1 block">Custom Affiliate URL (overrides &quot;View Latest Deal&quot; button)</label><input type="url" value={form.affiliateUrl} onChange={(e) => setForm((f) => ({ ...f, affiliateUrl: e.target.value }))} placeholder="https://www.amazon.com/dp/B08V8HS2Z4?tag=yourtag-20" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" />{form.affiliateUrl && <p className="text-[10px] text-green-400 mt-1">✓ Custom affiliate URL active — will override auto-generated URL</p>}</div>
              <div className="sm:col-span-2"><label className="text-xs text-gray-300 mb-1 block">Custom Price Check URL (overrides &quot;Check Price&quot; button)</label><input type="url" value={form.priceUrl} onChange={(e) => setForm((f) => ({ ...f, priceUrl: e.target.value }))} placeholder="https://www.amazon.com/dp/B08V8HS2Z4?tag=yourtag-20" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" />{form.priceUrl && <p className="text-[10px] text-green-400 mt-1">✓ Custom price check URL active — will override auto-generated URL</p>}</div>
            </div>
            {!form.affiliateUrl && !form.priceUrl && form.asin && (
              <div className="mt-3 p-3 bg-gray-800/50 border border-gray-700 rounded-lg">
                <p className="text-xs text-gray-300 mb-1.5 font-medium">Auto-generated preview (from ASIN + Merchant):</p>
                <p className="text-xs text-gray-400 font-mono truncate">https://www.amazon.com/dp/{form.asin}?tag=productreview0b-20</p>
              </div>
            )}
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Product Image</h4>
            <div>
              <div className="flex items-center gap-3">
                {imagePreview && (
                  <div className="w-20 h-20 rounded-lg bg-gray-800 overflow-hidden shrink-0 border border-gray-700">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                    onChange={handleImageUpload}
                    className="text-sm text-gray-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-amber-500/20 file:text-amber-400 hover:file:bg-amber-500/30"
                  />
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Supported: <span className="text-gray-300 font-medium">JPG, PNG, WebP, GIF</span> · Max <span className="text-gray-300 font-medium">3 MB</span>
                  </p>
                  {uploading && <p className="text-xs text-amber-400 mt-1 flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> Uploading...</p>}
                  {uploadError && (
                    <p className="text-xs text-red-400 mt-1 flex items-start gap-1 bg-red-500/10 border border-red-500/20 rounded px-2 py-1">
                      <span className="shrink-0">⚠</span>
                      <span>{uploadError}</span>
                    </p>
                  )}
                  {imagePreview && imagePreview.startsWith('data:') && (
                    <p className="text-[10px] text-green-400 mt-1">✓ Image uploaded & embedded</p>
                  )}
                </div>
              </div>
              <div className="mt-2">
                <label className="text-xs text-gray-300 mb-1 block">…or paste an image URL</label>
                <input
                  type="text"
                  value={imagePreview.startsWith('data:') ? '' : imagePreview}
                  onChange={(e) => { setImagePreview(e.target.value); setUploadError(null); }}
                  placeholder="https://example.com/product.jpg or /images/my-product.jpg"
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Gallery Images</h4>
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                {galleryImages.map((img, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-lg bg-gray-800 overflow-hidden group border border-gray-700">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => removeGalleryImage(idx)} className="absolute top-0.5 right-0.5 bg-red-500/80 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                  </div>
                ))}
                {galleryImages.length === 0 && (
                  <div className="w-20 h-20 rounded-lg bg-gray-800/50 border border-dashed border-gray-700 flex items-center justify-center text-gray-500 text-[10px] text-center px-1">No gallery</div>
                )}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                multiple
                onChange={handleGalleryUpload}
                className="text-sm text-gray-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-gray-800 file:text-gray-300 hover:file:bg-gray-700"
              />
              <p className="text-[11px] text-gray-400 mt-1.5">Supported: <span className="text-gray-300 font-medium">JPG, PNG, WebP, GIF</span> · Max <span className="text-gray-300 font-medium">3 MB</span> each · Multiple files allowed</p>
              {galleryUploading && <p className="text-xs text-amber-400 mt-1 flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> Uploading gallery...</p>}
              {galleryUploadError && (
                <p className="text-xs text-red-400 mt-1 flex items-start gap-1 bg-red-500/10 border border-red-500/20 rounded px-2 py-1">
                  <span className="shrink-0">⚠</span>
                  <span>{galleryUploadError}</span>
                </p>
              )}
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Content</h4>
            <div className="space-y-3">
              <div><label className="text-xs text-gray-300 mb-1 block">Excerpt</label><textarea value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} rows={2} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Summary</label><textarea value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Research Overview</label><textarea value={form.fullReview} onChange={(e) => setForm((f) => ({ ...f, fullReview: e.target.value }))} rows={6} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-300 mb-1 block">Who Is It For</label><textarea value={form.whoIsItFor} onChange={(e) => setForm((f) => ({ ...f, whoIsItFor: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
                <div><label className="text-xs text-gray-300 mb-1 block">Who Should Skip</label><textarea value={form.whoShouldSkip} onChange={(e) => setForm((f) => ({ ...f, whoShouldSkip: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              </div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Research Evidence & Rating Method</h4>
            <p className="text-xs text-gray-400 mb-3">Record the sources actually consulted. One source per line: Label | HTTPS URL | claim or specification supported | access date (YYYY-MM-DD) | manufacturer/support/independent/retailer. Add only sources you reviewed; do not imply hands-on testing.</p>
            <div className="space-y-3">
              <div><label className="text-xs text-gray-300 mb-1 block">Exact manufacturer model / SKU / variant</label><input type="text" value={form.modelIdentifier} onChange={(e) => setForm((current) => ({ ...current, modelIdentifier: e.target.value }))} placeholder="e.g. A1695, WF-1000XM5, 45L variant" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Research sources</label><textarea value={form.researchSources} onChange={(e) => setForm((current) => ({ ...current, researchSources: e.target.value }))} rows={4} placeholder={'Manufacturer specifications | https://example.com/specs | Dimensions and supported features | 2026-12-31 | manufacturer'} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500 resize-y" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Rating methodology (required to substantiate a non-zero rating)</label><textarea value={form.ratingMethod} onChange={(e) => setForm((current) => ({ ...current, ratingMethod: e.target.value }))} rows={2} placeholder="Describe the reproducible criteria and evidence behind this score, or leave blank and hide the rating." className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-y" /></div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Tags & Lists</h4>
            <div className="space-y-3">
              <div><label className="text-xs text-gray-300 mb-1 block">Best For (comma separated)</label><input type="text" value={form.bestFor} onChange={(e) => setForm((f) => ({ ...f, bestFor: e.target.value }))} placeholder="e.g., Travelers, Commuters" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" />{form.bestFor && (<div className="flex flex-wrap gap-1 mt-2">{form.bestFor.split(',').map((tag, i) => tag.trim() && <Badge key={i} className="bg-amber-500/20 text-amber-400 text-[10px] border-amber-500/30">{tag.trim()}</Badge>)}</div>)}</div>
              <div><label className="text-xs text-gray-300 mb-1 block">Pros (one per line)</label><textarea value={form.pros} onChange={(e) => setForm((f) => ({ ...f, pros: e.target.value }))} rows={3} placeholder="One pro per line" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Cons (one per line)</label><textarea value={form.cons} onChange={(e) => setForm((f) => ({ ...f, cons: e.target.value }))} rows={3} placeholder="One con per line" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Tags (comma separated)</label><input type="text" value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="e.g., wireless, noise-cancelling" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Features</h4>
            <div className="space-y-2">
              {Object.entries(features).map(([key, value]) => (<div key={key} className="flex items-center gap-2"><span className="text-sm text-white font-medium w-40 shrink-0 truncate">{key}</span><span className="text-sm text-gray-400 flex-1 truncate">{value}</span><button onClick={() => removeFeature(key)} className="text-red-400 hover:text-red-300 shrink-0"><X size={14} /></button></div>))}
              <div className="flex items-center gap-2"><input type="text" value={newFeatureKey} onChange={(e) => setNewFeatureKey(e.target.value)} placeholder="Feature name" className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-amber-500" /><input type="text" value={newFeatureValue} onChange={(e) => setNewFeatureValue(e.target.value)} placeholder="Value" className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-amber-500" /><Button variant="outline" size="sm" onClick={addFeature} className="border-gray-600 text-gray-300 shrink-0">Add</Button></div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Specifications</h4>
            <div className="space-y-2">
              {Object.entries(specifications).map(([key, value]) => (<div key={key} className="flex items-center gap-2"><span className="text-sm text-white font-medium w-40 shrink-0 truncate">{key}</span><span className="text-sm text-gray-400 flex-1 truncate">{value}</span><button onClick={() => removeSpec(key)} className="text-red-400 hover:text-red-300 shrink-0"><X size={14} /></button></div>))}
              <div className="flex items-center gap-2"><input type="text" value={newSpecKey} onChange={(e) => setNewSpecKey(e.target.value)} placeholder="Spec name" className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-amber-500" /><input type="text" value={newSpecValue} onChange={(e) => setNewSpecValue(e.target.value)} placeholder="Value" className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-amber-500" /><Button variant="outline" size="sm" onClick={addSpec} className="border-gray-600 text-gray-300 shrink-0">Add</Button></div>
            </div>
          </section>
          <section>
            <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">Publishing</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="text-xs text-gray-300 mb-1 block">Review Status</label><select value={form.reviewStatus} onChange={(e) => setForm((f) => ({ ...f, reviewStatus: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"><option value="new">New</option><option value="verified">Verified</option><option value="updated">Updated</option></select></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Author</label><select value={form.authorSlug} onChange={(e) => setForm((f) => ({ ...f, authorSlug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"><option value="alex-rivera">Alex Rivera</option><option value="maya-chen">Maya Chen</option></select></div>
            </div>
          </section>
        </div>
        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-800 sticky bottom-0 bg-gray-900">
          {saveError && (
            <div className="flex-1 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{saveError}</span>
            </div>
          )}
          <Button variant="outline" onClick={onClose} className="border-gray-600 text-gray-300">Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving || uploading} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">{saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}</Button>
        </div>
      </div>
    </div>
  );
}

// ── Categories Content ──────────────────────────────────────────────────────

function CategoriesContent() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', image: '', featured: false, productCount: 0 });

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const openEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description, image: cat.image, featured: cat.featured ?? false, productCount: cat.productCount });
    setSaveError(null);
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingCategory(null);
    setForm({ name: '', slug: '', description: '', image: '', featured: false, productCount: 0 });
    setSaveError(null);
    setShowForm(true);
  };

  const handleNameChange = (name: string) => {
    setForm((f) => ({ ...f, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }));
  };

  const handleSubmit = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      let res: Response;
      if (editingCategory) {
        res = await fetch('/api/categories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, slug: editingCategory.slug }) });
      } else {
        res = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSaveError(data.error || `Failed to save category (HTTP ${res.status})`);
        setSaving(false);
        return;
      }
      fetchCategories();
      useDataStore.getState().invalidateCategories();
      setShowForm(false);
    } catch (err) {
      setSaveError('Network error — the server may still be starting up, please try again in a moment');
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await fetch('/api/categories', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: deleteTarget.slug }) });
      fetchCategories();
      useDataStore.getState().invalidateCategories();
    } catch (err) {
      console.error('Failed to delete category:', err);
    }
    setDeleteTarget(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 bg-gray-800 rounded animate-pulse" />
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
        </div>
        <Card className="bg-gray-900 border-gray-800 overflow-hidden">
          <TableSkeleton rows={5} cols={6} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-300">{categories.length} categories</p>
        <Button onClick={openCreate} className="bg-amber-500 hover:bg-amber-400 text-black font-medium"><FolderOpen size={16} className="mr-1.5" /> Add Category</Button>
      </div>
      <Card className="bg-gray-900 border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 bg-gray-900/50"><th className="text-left py-3 px-4 text-gray-300 font-medium">Image</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Name</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Slug</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Products</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Featured</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th></tr></thead>
            <tbody>
              {categories.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-gray-400">No categories found. Seed the database or add a category.</td></tr>
              ) : (
                categories.map((cat, idx) => (
                  <tr key={cat.id} className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${idx % 2 === 0 ? 'bg-gray-900/30' : ''}`}>
                    <td className="py-2.5 px-4"><div className="w-10 h-10 rounded bg-gray-800 overflow-hidden">{cat.image ? <img src={cat.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FolderOpen size={16} className="text-gray-400" /></div>}</div></td>
                    <td className="py-2.5 px-4 text-white font-medium">{cat.name}</td>
                    <td className="py-2.5 px-4 text-gray-400 font-mono text-xs">{cat.slug}</td>
                    <td className="py-2.5 px-4 text-gray-400">{cat.productCount}</td>
                    <td className="py-2.5 px-4">{cat.featured ? <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">Featured</Badge> : <span className="text-gray-400">—</span>}</td>
                    <td className="py-2.5 px-4"><div className="flex items-center gap-1"><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-amber-400" onClick={() => openEdit(cat)}>Edit</Button><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-red-400" onClick={() => setDeleteTarget(cat)}>Delete</Button></div></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg my-8">
            <div className="flex items-center justify-between p-4 border-b border-gray-800"><h3 className="text-lg font-semibold text-white">{editingCategory ? 'Edit Category' : 'Add New Category'}</h3><button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-800 rounded" aria-label="Close"><X size={20} className="text-gray-400" /></button></div>
            <div className="p-4 sm:p-6 space-y-4">
              <div><label className="text-xs text-gray-300 mb-1 block">Name</label><input type="text" value={form.name} onChange={(e) => handleNameChange(e.target.value)} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Slug</label><input type="text" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Description</label><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Image URL</label><input type="text" value={form.image} onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} placeholder="/images/category-slug.jpg" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div className="flex items-center gap-3"><label className="text-sm text-gray-300">Featured</label><button onClick={() => setForm((f) => ({ ...f, featured: !f.featured }))} className={`w-10 h-5 rounded-full transition-colors ${form.featured ? 'bg-amber-500' : 'bg-gray-700'} relative`}><div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.featured ? 'left-5.5' : 'left-0.5'}`} /></button></div>
            </div>
            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-800">{saveError && (<div className="flex-1 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2"><AlertTriangle size={14} className="shrink-0" /><span>{saveError}</span></div>)}<Button variant="outline" onClick={() => setShowForm(false)} className="border-gray-600 text-gray-300">Cancel</Button><Button onClick={handleSubmit} disabled={saving} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">{saving ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}</Button></div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-white mb-2">Delete Category</h3>
            <p className="text-gray-400 text-sm mb-4">Are you sure you want to delete &quot;{deleteTarget.name}&quot;?</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} className="border-gray-600 text-gray-300">Cancel</Button>
              <Button variant="destructive" onClick={handleDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Brands Content ───────────────────────────────────────────────────────────

function BrandsContent() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState({ slug: '', name: '', logo: '', description: '', founded: '', headquarters: '', website: '', categories: '', productCount: 0 });

  const fetchBrands = useCallback(async () => {
    try {
      const res = await fetch('/api/brands');
      if (res.ok) {
        const data = await res.json();
        setBrands(data.brands || []);
      }
    } catch (err) {
      console.error('Failed to fetch brands:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBrands(); }, [fetchBrands]);

  const openEdit = (brand: BrandItem) => {
    setEditingBrand(brand);
    setForm({
      slug: brand.slug, name: brand.name, logo: brand.logo, description: brand.description,
      founded: brand.founded || '', headquarters: brand.headquarters || '', website: brand.website || '',
      categories: Array.isArray(brand.categories) ? brand.categories.join(', ') : '', productCount: brand.productCount,
    });
    setSaveError(null);
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingBrand(null);
    setForm({ slug: '', name: '', logo: '', description: '', founded: '', headquarters: '', website: '', categories: '', productCount: 0 });
    setSaveError(null);
    setShowForm(true);
  };

  const handleNameChange = (name: string) => {
    setForm((f) => ({ ...f, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }));
  };

  const handleSubmit = async () => {
    setSaving(true);
    setSaveError(null);
    const categoriesArray = form.categories.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = { ...form, categories: categoriesArray };

    try {
      let res: Response;
      if (editingBrand) {
        res = await fetch('/api/brands', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, slug: editingBrand.slug }) });
      } else {
        res = await fetch('/api/brands', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSaveError(data.error || `Failed to save brand (HTTP ${res.status})`);
        setSaving(false);
        return;
      }
      fetchBrands();
      useDataStore.getState().invalidateBrands();
      setShowForm(false);
    } catch (err) {
      setSaveError('Network error — the server may still be starting up, please try again in a moment');
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await fetch('/api/brands', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: deleteTarget.slug }) });
      fetchBrands();
      useDataStore.getState().invalidateBrands();
    } catch (err) {
      console.error('Failed to delete brand:', err);
    }
    setDeleteTarget(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 bg-gray-800 rounded animate-pulse" />
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
        </div>
        <Card className="bg-gray-900 border-gray-800 overflow-hidden">
          <TableSkeleton rows={5} cols={5} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-300">{brands.length} brands</p>
        <Button onClick={openCreate} className="bg-amber-500 hover:bg-amber-400 text-black font-medium"><Building2 size={16} className="mr-1.5" /> Add Brand</Button>
      </div>
      <Card className="bg-gray-900 border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 bg-gray-900/50"><th className="text-left py-3 px-4 text-gray-300 font-medium">Logo</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Name</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Slug</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Products</th><th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th></tr></thead>
            <tbody>
              {brands.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-gray-400">No brands found. Seed the database or add a brand.</td></tr>
              ) : (
                brands.map((brand, idx) => (
                  <tr key={brand.slug} className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${idx % 2 === 0 ? 'bg-gray-900/30' : ''}`}>
                    <td className="py-2.5 px-4"><div className="w-10 h-10 rounded bg-gray-800 overflow-hidden">{brand.logo ? <img src={brand.logo} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Building2 size={16} className="text-gray-400" /></div>}</div></td>
                    <td className="py-2.5 px-4 text-white font-medium">{brand.name}</td>
                    <td className="py-2.5 px-4 text-gray-400 font-mono text-xs">{brand.slug}</td>
                    <td className="py-2.5 px-4 text-gray-400">{brand.productCount}</td>
                    <td className="py-2.5 px-4"><div className="flex items-center gap-1"><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-amber-400" onClick={() => openEdit(brand)}>Edit</Button><Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-red-400" onClick={() => setDeleteTarget(brand)}>Delete</Button></div></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg my-8">
            <div className="flex items-center justify-between p-4 border-b border-gray-800"><h3 className="text-lg font-semibold text-white">{editingBrand ? 'Edit Brand' : 'Add New Brand'}</h3><button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-800 rounded" aria-label="Close"><X size={20} className="text-gray-400" /></button></div>
            <div className="p-4 sm:p-6 space-y-4">
              <div><label className="text-xs text-gray-300 mb-1 block">Name</label><input type="text" value={form.name} onChange={(e) => handleNameChange(e.target.value)} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Slug</label><input type="text" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Logo URL</label><input type="text" value={form.logo} onChange={(e) => setForm((f) => ({ ...f, logo: e.target.value }))} placeholder="/images/brand-slug.jpg" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Description</label><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none" /></div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-300 mb-1 block">Founded</label><input type="text" value={form.founded} onChange={(e) => setForm((f) => ({ ...f, founded: e.target.value }))} placeholder="e.g., 1946" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
                <div><label className="text-xs text-gray-300 mb-1 block">Headquarters</label><input type="text" value={form.headquarters} onChange={(e) => setForm((f) => ({ ...f, headquarters: e.target.value }))} placeholder="e.g., Tokyo, Japan" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
              </div>
              <div><label className="text-xs text-gray-300 mb-1 block">Website</label><input type="text" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} placeholder="https://example.com" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-amber-500" /></div>
              <div><label className="text-xs text-gray-300 mb-1 block">Categories (comma separated slugs)</label><input type="text" value={form.categories} onChange={(e) => setForm((f) => ({ ...f, categories: e.target.value }))} placeholder="e.g., electronics, audio" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500" /></div>
            </div>
            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-800">{saveError && (<div className="flex-1 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2"><AlertTriangle size={14} className="shrink-0" /><span>{saveError}</span></div>)}<Button variant="outline" onClick={() => setShowForm(false)} className="border-gray-600 text-gray-300">Cancel</Button><Button onClick={handleSubmit} disabled={saving} className="bg-amber-500 hover:bg-amber-400 text-black font-medium">{saving ? 'Saving...' : editingBrand ? 'Update Brand' : 'Create Brand'}</Button></div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-white mb-2">Delete Brand</h3>
            <p className="text-gray-400 text-sm mb-4">Are you sure you want to delete &quot;{deleteTarget.name}&quot;?</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} className="border-gray-600 text-gray-300">Cancel</Button>
              <Button variant="destructive" onClick={handleDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Messages Content ─────────────────────────────────────────────────────────

interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

function MessagesContent() {
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch('/api/contact?limit=100', { credentials: 'same-origin', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  const toggleRead = async (id: string, currentIsRead: boolean) => {
    try {
      const res = await fetch('/api/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isRead: !currentIsRead }),
      });
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) => (m.id === id ? { ...m, isRead: !currentIsRead } : m))
        );
      }
    } catch (err) {
      console.error('Failed to toggle read status:', err);
    }
  };

  const deleteMessage = async (id: string) => {
    try {
      const res = await fetch(`/api/contact?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        setTotal((prev) => prev - 1);
      }
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  };

  const markAllRead = async () => {
    const unread = messages.filter((m) => !m.isRead);
    for (const msg of unread) {
      await toggleRead(msg.id, false);
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const truncate = (str: string, len: number) =>
    str.length > len ? str.slice(0, len) + '…' : str;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-10 w-48 bg-gray-800 rounded-lg animate-pulse" />
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
        </div>
        <Card className="bg-gray-900 border-gray-800 overflow-hidden">
          <TableSkeleton rows={5} cols={6} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <MessageSquare size={16} />
            <span>{total} message{total !== 1 ? 's' : ''}</span>
          </div>
          {unreadCount > 0 && (
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">
              {unreadCount} unread
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchMessages}
            className="border-gray-600 text-gray-300 hover:text-white"
          >
            <RefreshCw size={14} className="mr-1.5" />
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button
              size="sm"
              onClick={markAllRead}
              className="bg-amber-500 hover:bg-amber-400 text-black font-medium"
            >
              <MailOpen size={14} className="mr-1.5" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-gray-900 border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900/50">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Name</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Email</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Subject</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Message</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Date</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {messages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <MessageSquare size={32} className="mx-auto mb-2 text-gray-400" />
                    <p>No messages yet.</p>
                    <p className="text-xs mt-1">Messages from the contact form will appear here.</p>
                  </td>
                </tr>
              ) : (
                messages.map((msg, idx) => (
                  <React.Fragment key={msg.id}>
                    <tr
                      className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors cursor-pointer ${
                        idx % 2 === 0 ? 'bg-gray-900/30' : ''
                      } ${!msg.isRead ? 'bg-amber-500/5' : ''}`}
                      onClick={() => setExpandedId(expandedId === msg.id ? null : msg.id)}
                    >
                      <td className="py-2.5 px-4">
                        {msg.isRead ? (
                          <MailOpen size={16} className="text-gray-400" />
                        ) : (
                          <Mail size={16} className="text-amber-500" />
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`font-medium ${!msg.isRead ? 'text-white' : 'text-gray-300'}`}>
                          {msg.name}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-gray-400 text-xs">{msg.email}</td>
                      <td className="py-2.5 px-4 text-gray-300 max-w-[150px] truncate">
                        {msg.subject || <span className="text-gray-400 italic">No subject</span>}
                      </td>
                      <td className="py-2.5 px-4 text-gray-400 max-w-[200px] truncate">
                        {truncate(msg.message, 60)}
                      </td>
                      <td className="py-2.5 px-4 text-gray-400 text-xs whitespace-nowrap">
                        {formatDate(msg.createdAt)}
                      </td>
                      <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-2 ${msg.isRead ? 'text-gray-400 hover:text-amber-400' : 'text-amber-400 hover:text-amber-300'}`}
                            onClick={() => toggleRead(msg.id, msg.isRead)}
                            title={msg.isRead ? 'Mark as unread' : 'Mark as read'}
                          >
                            {msg.isRead ? <Mail size={14} /> : <MailOpen size={14} />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-gray-400 hover:text-red-400"
                            onClick={() => deleteMessage(msg.id)}
                            title="Delete message"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {expandedId === msg.id && (
                      <tr className="bg-gray-800/20">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">From:</span>
                              <span className="text-white font-medium">{msg.name}</span>
                              <span className="text-gray-400 text-xs">({msg.email})</span>
                            </div>
                            {msg.subject && (
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Subject:</span>
                                <span className="text-gray-300">{msg.subject}</span>
                              </div>
                            )}
                            <div>
                              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Message:</span>
                              <p className="text-gray-300 mt-1 whitespace-pre-wrap text-sm leading-relaxed">{msg.message}</p>
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className={`border-gray-700 ${msg.isRead ? 'text-gray-400' : 'text-amber-400'}`}
                                onClick={() => toggleRead(msg.id, msg.isRead)}
                              >
                                {msg.isRead ? <Mail size={14} className="mr-1" /> : <MailOpen size={14} className="mr-1" />}
                                {msg.isRead ? 'Mark Unread' : 'Mark as Read'}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-gray-600 text-gray-300 hover:text-red-400"
                                onClick={() => deleteMessage(msg.id)}
                              >
                                <Trash2 size={14} className="mr-1" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ── Blog Content ──────────────────────────────────────────────────────────────

interface BlogPostItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  content: string;
  publishedAt: string;
  updatedAt: string;
  authorSlug: string;
  tags: string[];
  sources?: { label: string; url: string; supports?: string; accessedAt?: string; sourceType?: 'manufacturer' | 'support' | 'independent' | 'retailer' }[];
  readingTime: number;
}

function BlogContent() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPostItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formExcerpt, setFormExcerpt] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formAuthorSlug, setFormAuthorSlug] = useState('alex-rivera');
  const [formImage, setFormImage] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formSources, setFormSources] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/blog');
      const data = await res.json();
      setPosts(data.posts || []);
    } catch (err) {
      console.error('Error loading blog posts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Auto-generate slug from title
  useEffect(() => {
    if (formTitle && !editingPost) {
      setFormSlug(formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  }, [formTitle, editingPost]);

  const resetForm = () => {
    setFormTitle(''); setFormSlug(''); setFormExcerpt(''); setFormContent('');
    setFormCategory(''); setFormAuthorSlug('alex-rivera'); setFormImage('');
    setFormTags(''); setFormSources(''); setShowForm(false); setEditingPost(null);
  };

  const openEdit = (post: BlogPostItem) => {
    setEditingPost(post);
    setFormTitle(post.title); setFormSlug(post.slug); setFormExcerpt(post.excerpt);
    setFormContent(post.content); setFormCategory(post.category); setFormAuthorSlug(post.authorSlug);
    setFormImage(post.image); setFormTags(Array.isArray(post.tags) ? post.tags.join(', ') : '');
    setFormSources(Array.isArray(post.sources) ? post.sources.map((source) => [source.label, source.url, source.supports ?? '', source.accessedAt ?? '', source.sourceType ?? ''].join(' | ')).join('\n') : '');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formTitle || !formSlug || !formContent || !formCategory) return;
    setSaving(true);
    try {
      const tags = formTags.split(',').map(t => t.trim()).filter(Boolean);
      const sources = formSources.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
        const [label = '', url = '', supports = '', accessedAt = '', sourceType = ''] = line.split('|').map((part) => part.trim());
        return { label, url, supports, accessedAt, sourceType };
      });
      if (editingPost) {
        const res = await fetch('/api/blog', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: editingPost.slug, title: formTitle, excerpt: formExcerpt, content: formContent, category: formCategory, authorSlug: formAuthorSlug, image: formImage, tags, sources }),
        });
        if (!res.ok) throw new Error('Failed to update post');
      } else {
        const res = await fetch('/api/blog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: formSlug, title: formTitle, excerpt: formExcerpt, content: formContent, category: formCategory, authorSlug: formAuthorSlug, image: formImage, tags, sources }),
        });
        if (!res.ok) throw new Error('Failed to create post');
      }
      resetForm();
      await loadData();
      useDataStore.getState().invalidateBlogPosts();
    } catch (err) {
      console.error('Error saving blog post:', err);
      alert('Failed to save blog post');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch('/api/blog', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: deleteTarget.slug }),
      });
      if (!res.ok) throw new Error('Failed to delete post');
      setDeleteTarget(null);
      await loadData();
      useDataStore.getState().invalidateBlogPosts();
    } catch (err) {
      console.error('Error deleting blog post:', err);
      alert('Failed to delete blog post');
    }
  };

  const filteredPosts = posts.filter(p =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Blog Posts</h2>
          <p className="text-gray-300 text-sm mt-1">{posts.length} posts published</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }} className="bg-amber-500 hover:bg-amber-400 text-black font-semibold">
          <Plus size={16} className="mr-2" /> New Post
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input
          type="text" placeholder="Search posts..." value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
      </div>

      {/* Blog Form */}
      {showForm && (
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{editingPost ? 'Edit Post' : 'New Blog Post'}</h3>
              <button onClick={resetForm} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Title *</label>
                <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Slug *</label>
                <input type="text" value={formSlug} onChange={(e) => setFormSlug(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Category *</label>
                <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50">
                  <option value="">Select category</option>
                  <option value="Travel Gear">Travel Gear</option>
                  <option value="Home & Office">Home & Office</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Fitness">Fitness</option>
                  <option value="Outdoor">Outdoor</option>
                  <option value="Audio">Audio</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Author</label>
                <select value={formAuthorSlug} onChange={(e) => setFormAuthorSlug(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50">
                  <option value="alex-rivera">Alex Rivera</option>
                  <option value="maya-chen">Maya Chen</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Image URL</label>
                <input type="text" value={formImage} onChange={(e) => setFormImage(e.target.value)} placeholder="/images/blog-my-post.jpg" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Excerpt</label>
                <textarea value={formExcerpt} onChange={(e) => setFormExcerpt(e.target.value)} rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Content * (plain text)</label>
                <textarea value={formContent} onChange={(e) => setFormContent(e.target.value)} rows={8} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Tags (comma-separated)</label>
                <input type="text" value={formTags} onChange={(e) => setFormTags(e.target.value)} placeholder="travel, tech, gadgets" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Research sources (one per line)</label>
                <p className="text-xs text-gray-400 mb-2">Format: Label | HTTPS URL | claim supported | access date (YYYY-MM-DD) | manufacturer/support/independent/retailer. Add only references actually consulted.</p>
                <textarea value={formSources} onChange={(e) => setFormSources(e.target.value)} rows={4} placeholder="Official product documentation | https://example.com/specs | Published dimensions and compatibility | 2026-12-31 | manufacturer" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={handleSave} disabled={saving || !formTitle || !formSlug || !formContent || !formCategory} className="bg-amber-500 hover:bg-amber-400 text-black font-semibold">
                {saving ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Star size={16} className="mr-2" />}
                {editingPost ? 'Update Post' : 'Create Post'}
              </Button>
              <Button variant="ghost" onClick={resetForm} className="text-gray-400">Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <Card className="bg-red-950/50 border-red-800">
          <CardContent className="p-6">
            <p className="text-white mb-4">Are you sure you want to delete &ldquo;{deleteTarget.title}&rdquo;?</p>
            <div className="flex gap-3">
              <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-500 text-white">Delete</Button>
              <Button variant="ghost" onClick={() => setDeleteTarget(null)} className="text-gray-400">Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Posts List */}
      <Card className="bg-gray-900 border-gray-700">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Title</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Author</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Published</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Read Time</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No blog posts found</td></tr>
              ) : filteredPosts.map((post) => (
                <tr key={post.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white line-clamp-1">{post.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{post.slug}</div>
                  </td>
                  <td className="px-4 py-3"><Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">{post.category}</Badge></td>
                  <td className="px-4 py-3 text-gray-300 text-sm">{post.authorSlug}</td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{post.readingTime}m</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(post)} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition-colors" aria-label="Edit post">
                        <Edit size={14} />
                      </button>
                      <button onClick={() => setDeleteTarget(post)} className="p-1.5 hover:bg-red-900/50 rounded text-gray-400 hover:text-red-400 transition-colors" aria-label="Delete post">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
