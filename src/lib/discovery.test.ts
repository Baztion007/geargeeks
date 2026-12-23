import type { Brand, Category, Product } from '@/lib/types';
import { rankRelatedBrands, rankRelatedCategories, rankRelatedProducts } from './discovery';

const product = (overrides: Partial<Product>): Product => ({
  id: 'p1', slug: 'current', title: 'Current product', image: '', gallery: [], excerpt: '',
  category: 'Travel Gear', categorySlug: 'travel', subcategory: '', brand: 'Anker', brandSlug: 'anker',
  features: {}, pros: [], cons: [], rating: 0, ratingBreakdown: {overall:0,performance:0,easeOfUse:0,value:0,buildQuality:0,features:0},
  asin: '', merchant: 'amazon', tags: ['charging','travel'], updatedAt: '2026-01-01', publishedAt: '2025-01-01',
  authorSlug: '', reviewStatus: 'new', bestFor: [], summary: '', fullReview: '', whoIsItFor: '', whoShouldSkip: '',
  specifications: {}, relatedProducts: [], ...overrides,
});
const category = (slug: string, name: string): Category => ({id:slug,slug,name,description:'',image:'',productCount:1});
const brand = (slug: string, categories: string[]): Brand => ({slug,name:slug,logo:'',description:'',categories,productCount:1});
function assertEqual(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${label}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
}

const current = product({});
const explicit = product({id:'p2',slug:'explicit',title:'Explicit link',categorySlug:'other',brandSlug:'other',tags:['unrelated']});
const sameBrand = product({id:'p3',slug:'same-brand',title:'Same brand',categorySlug:'other',tags:['unrelated']});
const sameCategory = product({id:'p4',slug:'same-category',title:'Same category',brandSlug:'other',tags:['unrelated']});
const unrelated = product({id:'p5',slug:'unrelated',title:'Unrelated',categorySlug:'other',brandSlug:'other',tags:['unrelated']});
current.relatedProducts = ['explicit'];
assertEqual(rankRelatedProducts(current,[unrelated,sameCategory,sameBrand,explicit]).map((p)=>p.slug),['explicit','same-brand','same-category'], 'prioritizes explicit links and shared product context');

const products=[current,product({id:'p6',slug:'related-category',categorySlug:'related',brandSlug:'anker',tags:['travel','charging']}),product({id:'p7',slug:'other-category',categorySlug:'other',brandSlug:'different',tags:['unrelated']})];
assertEqual(rankRelatedCategories('travel',[category('other','Other'),category('related','Related'),category('travel','Travel')],products).map((c)=>c.slug),['related'],'omits categories without shared products or tags');
assertEqual(rankRelatedBrands(brand('anker',['travel','audio']),[brand('jbl',['audio']),brand('sony',['audio','travel']),brand('other',['fitness'])]).map((b)=>b.slug),['sony','jbl'],'orders brands by shared categories and excludes unrelated brands');
