import type { BlogPost, Brand, BuyingGuide, Category, Product } from '@/lib/types';
import {
  getSearchIndexableBlogPosts, getSearchIndexableBrands, getSearchIndexableCategories,
  getSearchIndexableGuides, getSearchIndexableProducts,
} from '@/lib/search-indexability';

export type DiscoveryEntity = 'home' | 'hub' | 'product' | 'category' | 'brand' | 'guide' | 'article';
export interface DiscoveryNode { path: string; entity: DiscoveryEntity; title: string; }
export interface DiscoveryIssue { code: 'orphan-page' | 'deep-page' | 'broken-reference' | 'duplicate-edge'; severity: 'error' | 'warning'; path: string; message: string; }
export interface DiscoveryGraphReport {
  generatedAt: string;
  totals: { pages: number; links: number; reachable: number; orphaned: number; deep: number; brokenReferences: number; maxDepth: number };
  depthBuckets: Record<string, number>;
  nodes: Array<DiscoveryNode & { inbound: number; outbound: number; depth: number | null }>;
  issues: DiscoveryIssue[];
}
type Input = { products: Product[]; categories: Category[]; brands: Brand[]; guides: BuyingGuide[]; posts: BlogPost[]; generatedAt?: string; deepThreshold?: number };

export function buildInternalDiscoveryGraph(input: Input): DiscoveryGraphReport {
  const products = getSearchIndexableProducts(input.products);
  const categories = getSearchIndexableCategories(input.categories, products);
  const brands = getSearchIndexableBrands(input.brands, products);
  const guides = getSearchIndexableGuides(input.guides, products);
  const posts = getSearchIndexableBlogPosts(input.posts);
  const nodes = new Map<string, DiscoveryNode>();
  const edges = new Set<string>();
  const issues: DiscoveryIssue[] = [];
  const addNode = (node: DiscoveryNode) => nodes.set(node.path, node);
  const addEdge = (from: string, to: string, context: string) => {
    if (!nodes.has(from) || !nodes.has(to)) {
      issues.push({ code: 'broken-reference', severity: 'warning', path: from, message: `${context} points to a page that is not eligible or does not exist: ${to}` });
      return;
    }
    const key = from + '>' + to;
    if (edges.has(key)) issues.push({ code: 'duplicate-edge', severity: 'warning', path: from, message: `Duplicate internal link relationship to ${to}.` });
    edges.add(key);
  };
  const home = '/';
  addNode({ path: home, entity: 'home', title: 'Home' });
  const pPath = (slug: string) => '/products/' + slug;
  const cPath = (slug: string) => '/categories/' + slug;
  const bPath = (slug: string) => '/brands/' + slug;
  const gPath = (slug: string) => '/guides/' + slug;
  const aPath = (slug: string) => '/blog/' + slug;
  const hubs = ['/products', '/categories', '/brands', '/guides', '/blog', '/site-map'];
  hubs.forEach((path) => addNode({ path, entity: 'hub', title: path.slice(1) }));
  hubs.forEach((path) => addEdge(home, path, 'Homepage navigation'));
  products.forEach((product) => addEdge('/products', pPath(product.slug), 'Product catalogue hub'));
  products.forEach((product) => addEdge('/site-map', pPath(product.slug), 'Site directory product listing'));
  categories.forEach((category) => addEdge('/site-map', cPath(category.slug), 'Site directory category listing'));
  brands.forEach((brand) => addEdge('/site-map', bPath(brand.slug), 'Site directory brand listing'));
  guides.forEach((guide) => addEdge('/site-map', gPath(guide.slug), 'Site directory guide listing'));
  posts.forEach((post) => addEdge('/site-map', aPath(post.slug), 'Site directory article listing'));
  products.forEach((p) => addNode({ path: pPath(p.slug), entity: 'product', title: p.title }));
  categories.forEach((c) => addNode({ path: cPath(c.slug), entity: 'category', title: c.name }));
  brands.forEach((b) => addNode({ path: bPath(b.slug), entity: 'brand', title: b.name }));
  guides.forEach((g) => addNode({ path: gPath(g.slug), entity: 'guide', title: g.title }));
  posts.forEach((p) => addNode({ path: aPath(p.slug), entity: 'article', title: p.title }));

  categories.forEach((c) => {
    addEdge('/categories', cPath(c.slug), 'Category hub');
    products.filter((p) => p.categorySlug === c.slug).forEach((p) => addEdge(cPath(c.slug), pPath(p.slug), 'Category product listing'));
    guides.filter((g) => g.categorySlug === c.slug).forEach((g) => addEdge(cPath(c.slug), gPath(g.slug), 'Category buying guide'));
    posts.filter((p) => p.category.toLowerCase() === c.name.toLowerCase()).forEach((p) => addEdge(cPath(c.slug), aPath(p.slug), 'Category editorial content'));
  });
  brands.forEach((b) => {
    addEdge('/brands', bPath(b.slug), 'Brand directory');
    products.filter((p) => p.brandSlug === b.slug).forEach((p) => addEdge(bPath(b.slug), pPath(p.slug), 'Brand product listing'));
  });
  guides.forEach((g) => {
    addEdge('/guides', gPath(g.slug), 'Buying guide directory');
    g.recommendedProducts.forEach((slug) => addEdge(gPath(g.slug), pPath(slug), 'Guide recommended product'));
    products.filter((p) => g.recommendedProducts.includes(p.slug)).forEach((p) => {
      posts.filter((a) => a.tags.some((tag) => [...p.tags, ...p.bestFor].some((value) => value.toLowerCase() === tag.toLowerCase()))).forEach((a) => addEdge(gPath(g.slug), aPath(a.slug), 'Guide related article'));
    });
  });
  posts.forEach((a) => addEdge('/blog', aPath(a.slug), 'Blog directory'));
  products.forEach((p) => {
    p.relatedProducts.forEach((slug) => addEdge(pPath(p.slug), pPath(slug), 'Related product reference'));
    guides.filter((g) => g.recommendedProducts.includes(p.slug)).forEach((g) => addEdge(pPath(p.slug), gPath(g.slug), 'Product buying guide'));
    posts.filter((a) => a.tags.some((tag) => [...p.tags, ...p.bestFor].some((value) => value.toLowerCase() === tag.toLowerCase()))).forEach((a) => addEdge(pPath(p.slug), aPath(a.slug), 'Product related article'));
  });
  posts.forEach((a) => {
    const matchingGuides = guides.filter((g) => g.categorySlug === categories.find((c) => c.name.toLowerCase() === a.category.toLowerCase())?.slug);
    matchingGuides.forEach((g) => addEdge(aPath(a.slug), gPath(g.slug), 'Article related guide'));
  });

  const inbound = new Map<string, number>(), outbound = new Map<string, number>();
  nodes.forEach((_, path) => { inbound.set(path, 0); outbound.set(path, 0); });
  edges.forEach((edge) => { const [from, to] = edge.split('>'); outbound.set(from, (outbound.get(from) ?? 0) + 1); inbound.set(to, (inbound.get(to) ?? 0) + 1); });
  const depth = new Map<string, number>([[home, 0]]);
  const queue = [home];
  while (queue.length) {
    const current = queue.shift()!;
    const currentDepth = depth.get(current)!;
    for (const edge of edges) {
      const [from, to] = edge.split('>');
      if (from === current && !depth.has(to)) { depth.set(to, currentDepth + 1); queue.push(to); }
    }
  }
  const threshold = Math.max(2, input.deepThreshold ?? 4);
  const rows = [...nodes.values()].map((node) => ({ ...node, inbound: inbound.get(node.path) ?? 0, outbound: outbound.get(node.path) ?? 0, depth: depth.get(node.path) ?? null }));
  for (const row of rows) {
    if (row.entity !== 'home' && row.entity !== 'hub' && row.inbound === 0) issues.push({ code: 'orphan-page', severity: 'error', path: row.path, message: 'No eligible internal page links to this URL.' });
    if (row.depth !== null && row.depth > threshold) issues.push({ code: 'deep-page', severity: 'warning', path: row.path, message: `Page is ${row.depth} clicks from the homepage (review threshold: ${threshold}).` });
    if (row.depth === null) issues.push({ code: 'orphan-page', severity: 'error', path: row.path, message: 'Page cannot be reached from the homepage through the modeled internal links.' });
  }
  const depthBuckets: Record<string, number> = {};
  rows.forEach((row) => { const key = row.depth === null ? 'unreachable' : String(row.depth); depthBuckets[key] = (depthBuckets[key] ?? 0) + 1; });
  const deep = rows.filter((row) => row.depth !== null && row.depth > threshold).length;
  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    totals: { pages: rows.length, links: edges.size, reachable: rows.filter((r) => r.depth !== null).length, orphaned: rows.filter((r) => r.depth === null || (r.entity !== 'home' && r.entity !== 'hub' && r.inbound === 0)).length, deep, brokenReferences: issues.filter((i) => i.code === 'broken-reference').length, maxDepth: Math.max(0, ...rows.map((r) => r.depth ?? 0)) },
    depthBuckets, nodes: rows.sort((a, b) => (a.depth ?? 999) - (b.depth ?? 999) || a.path.localeCompare(b.path)), issues,
  };
}
