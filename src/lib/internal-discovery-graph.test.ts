import { describe, expect, test } from 'bun:test';
import type { BlogPost, BuyingGuide, Brand, Category, Product } from '@/lib/types';
import { buildInternalDiscoveryGraph } from './internal-discovery-graph';
const words = Array.from({length:120},(_,i)=>'specific detail '+i).join(' ');
const product: Product = { id:'p',slug:'travel-power-bank',title:'Travel Power Bank 20K',image:'/p.jpg',gallery:['/p.jpg'],excerpt:'A detailed product summary for travellers comparing portable charging products and practical features.',category:'Travel Gear',categorySlug:'travel-gear',subcategory:'Power',brand:'Example Brand',brandSlug:'example-brand',features:{Capacity:'20,000 mAh'},pros:['Portable'],cons:['Weight'],rating:0,ratingBreakdown:{overall:0,performance:0,easeOfUse:0,value:0,buildQuality:0,features:0},asin:'B012345678',merchant:'amazon',tags:['travel','charging'],updatedAt:'2026-12-31',publishedAt:'2026-01-01',authorSlug:'editor',reviewStatus:'updated',bestFor:['Travel'],summary:words,fullReview:words,whoIsItFor:'Travellers who need charging options.',whoShouldSkip:'People who do not need portable charging.',specifications:{Capacity:'20,000 mAh'},relatedProducts:[]};
const category: Category={id:'c',slug:'travel-gear',name:'Travel Gear',description:'Research-led travel products and buying information for different trip types and charging needs.',image:'/c.jpg',productCount:1};
const brand: Brand={slug:'example-brand',name:'Example Brand',logo:'/b.jpg',description:'Brand information and products with useful research notes for travellers comparing portable accessories.',categories:['travel-gear'],productCount:1};
const guide: BuyingGuide={id:'g',slug:'travel-charging-guide',title:'How to Compare Travel Power Banks',excerpt:'A practical guide to comparing portable charging options for travel.',image:'/g.jpg',category:'Travel Gear',categorySlug:'travel-gear',guideType:'best-products',introduction:words,recommendedProducts:[product.slug],comparisonData:[],decisionGuide:[],faq:[],updatedAt:'2026-12-31',authorSlug:'editor',readingTime:5};
const article: BlogPost={id:'a',slug:'travel-charging-basics',title:'Travel Charging Basics',excerpt:'A practical overview of charging considerations for international trips and daily use.',image:'/a.jpg',category:'Travel Gear',content:words,publishedAt:'2026-01-01',updatedAt:'2026-12-31',authorSlug:'editor',tags:['travel','charging'],readingTime:4};
describe('internal discovery graph',()=>{
 test('connects eligible pages from the homepage through hubs and contextual links',()=>{
  const report=buildInternalDiscoveryGraph({products:[product],categories:[category],brands:[brand],guides:[guide],posts:[article],generatedAt:'2026-12-31T00:00:00Z'});
  expect(report.totals.pages).toBe(12);
  expect(report.totals.reachable).toBe(12);
  expect(report.totals.orphaned).toBe(0);
  expect(report.nodes.find(n=>n.path==='/products/travel-power-bank')?.depth).toBeGreaterThan(0);
  expect(report.nodes.find(n=>n.path==='/products')?.entity).toBe('hub');
  expect(report.nodes.find(n=>n.path==='/site-map')?.entity).toBe('hub');
 });
 test('reports unresolved related product references rather than silently dropping them',()=>{
  const report=buildInternalDiscoveryGraph({products:[{...product,relatedProducts:['missing-product']}],categories:[category],brands:[brand],guides:[guide],posts:[article]});
  expect(report.issues.some(i=>i.code==='broken-reference' && i.message.includes('missing-product'))).toBe(true);
 });
 test('keeps product pages reachable through the dedicated catalogue and reports depth buckets',()=>{
  const isolatedProduct={...product,slug:'isolated-product',categorySlug:'unmapped-category',relatedProducts:[]};
  const report=buildInternalDiscoveryGraph({products:[isolatedProduct],categories:[category],brands:[],guides:[],posts:[]});
  expect(report.nodes.find(n=>n.path==='/products/isolated-product')?.depth).toBe(2);
  expect(report.issues.some(i=>i.code==='orphan-page' && i.path==='/products/isolated-product')).toBe(false);
  expect(report.depthBuckets['0']).toBe(1);
 });
});
