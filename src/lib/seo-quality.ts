import type { BlogPost, BuyingGuide, Category, Product } from '@/lib/types';
import { getProductAffiliateUrl, getProductCustomAffiliateUrl, isAllowedAmazonAffiliateUrl } from '@/lib/affiliate';
import { buildEditorialEvidenceReport } from '@/lib/editorial-evidence';
export type SearchIntent='informational'|'commercial-investigation'|'transactional';
export type SeoEntityType='product'|'category'|'guide'|'article';
export interface SeoQualityIssue{code:string;severity:'error'|'warning';entity:SeoEntityType;slug:string;message:string}
export interface SeoPageSummary{entity:SeoEntityType;slug:string;path:string;intent:SearchIntent;score:number;wordCount:number;titleLength:number;descriptionLength:number}
export interface SeoQualityReport{generatedAt:string;totals:{pages:number;errors:number;warnings:number;averageScore:number;byIntent:Record<SearchIntent,number>};evidence:{pages:number;sourcedPages:number;missingSources:number;missingModelIdentifiers:number;missingIndependentCorroboration:number;invalidSources:number;staleSources:number;unsupportedTestingClaims:number};pages:SeoPageSummary[];issues:SeoQualityIssue[];byCode:Record<string,number>}
interface PageInput{entity:SeoEntityType;slug:string;path:string;title:string;description:string;body:string;intent:SearchIntent;updatedAt?:string;minimumWords:number;hasConversionPath?:boolean}
const words=(v:string)=>v.trim().split(/\s+/).filter(Boolean).length;
const clean=(v:string)=>v.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
function validDate(v?:string){if(!v||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00.000Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v}
function pageInputs(x:{products:Product[];categories:Category[];guides:BuyingGuide[];posts:BlogPost[]}):PageInput[]{return[
...x.products.map((p):PageInput=>({entity:'product',slug:p.slug,path:'/products/'+p.slug,title:p.title+' Product Overview — GearGeekz',description:p.summary||p.excerpt,body:[p.excerpt,p.summary,p.fullReview,p.whoIsItFor,p.whoShouldSkip,...Object.values(p.features),...Object.values(p.specifications)].join(' '),intent:'transactional',updatedAt:p.updatedAt,minimumWords:90,hasConversionPath:isAllowedAmazonAffiliateUrl(getProductAffiliateUrl({merchant:p.merchant,productId:p.asin,productTitle:p.title,customUrl:getProductCustomAffiliateUrl(p)}))})),
...x.categories.map((c):PageInput=>({entity:'category',slug:c.slug,path:'/categories/'+c.slug,title:c.name+' Products & Buying Guides | GearGeekz',description:c.description,body:c.description,intent:'commercial-investigation',minimumWords:35})),
...x.guides.map((g):PageInput=>({entity:'guide',slug:g.slug,path:'/guides/'+g.slug,title:g.title+' | GearGeekz',description:g.excerpt,body:[g.introduction,...g.faq.map(f=>f.question+' '+f.answer),...g.decisionGuide.map(d=>d.useCase+' '+d.recommendation+' '+d.reason)].join(' '),intent:'commercial-investigation',updatedAt:g.updatedAt,minimumWords:100})),
...x.posts.map((p):PageInput=>({entity:'article',slug:p.slug,path:'/blog/'+p.slug,title:p.title+' | GearGeekz',description:p.excerpt,body:p.content,intent:'informational',updatedAt:p.updatedAt,minimumWords:150}))]}
export function buildSeoQualityReport(x:{products:Product[];categories:Category[];guides:BuyingGuide[];posts:BlogPost[];generatedAt?:string}):SeoQualityReport{
const generatedAt=x.generatedAt||new Date().toISOString(),now=new Date(generatedAt),pages=pageInputs(x),issues:SeoQualityIssue[]=[];
const evidenceReport=buildEditorialEvidenceReport({products:x.products,guides:x.guides,posts:x.posts,generatedAt});
for(const finding of evidenceReport.issues)issues.push({code:finding.code,severity:finding.severity,entity:finding.entity,slug:finding.slug,message:finding.message});
const add=(code:string,severity:'error'|'warning',p:PageInput,message:string)=>issues.push({code,severity,entity:p.entity,slug:p.slug,message});
const titles=new Map<string,string>(),descriptions=new Map<string,string>();
for(const p of pages){const t=clean(p.title),d=clean(p.description),body=clean(p.body),tk=t.toLowerCase(),dk=d.toLowerCase();
if(t.length<25||t.length>70)add('title-length','warning',p,'Review title length (roughly 25–70 characters) and keep the primary topic clear.');
if(titles.has(tk))add('duplicate-title','error',p,'Title duplicates '+titles.get(tk)+'; each page needs a distinct title.');else if(tk)titles.set(tk,p.path);
if(d.length<60||d.length>180)add('description-length','warning',p,'Review description length (roughly 60–180 characters) and explain the page value.');
if(descriptions.has(dk))add('duplicate-description','warning',p,'Description duplicates '+descriptions.get(dk)+'; write a distinct summary.');else if(dk)descriptions.set(dk,p.path);
if(words(body)<p.minimumWords)add('thin-content','warning',p,'Page has '+words(body)+' usable words; add helpful detail before expanding search targeting.');
if(p.updatedAt&&!validDate(p.updatedAt))add('invalid-updated-date','error',p,'Updated date is not a valid YYYY-MM-DD date.');
if(validDate(p.updatedAt)&&now.getTime()-new Date(p.updatedAt+'T00:00:00.000Z').getTime()>548*86400000)add('stale-content-review','warning',p,'Content is over 18 months old; verify facts and links before changing its date.');
if(p.entity==='product'&&!p.hasConversionPath)add('missing-affiliate-destination','error',p,'No valid merchant destination is available for this product page.');
if(p.entity==='category'&&!x.products.some(v=>v.categorySlug===p.slug))add('empty-category','warning',p,'Category has no live product inventory; review its primary shopping destination.');
if(p.entity==='guide'&&!x.guides.find(v=>v.slug===p.slug)?.recommendedProducts.some(s=>x.products.some(v=>v.slug===s)))add('guide-without-products','warning',p,'Guide has no resolvable catalogue products; review its shopping path.');
}
const summaries=pages.map((p):SeoPageSummary=>{const found=issues.filter(i=>i.entity===p.entity&&i.slug===p.slug);return{entity:p.entity,slug:p.slug,path:p.path,intent:p.intent,score:Math.max(0,100-found.reduce((n,i)=>n+(i.severity==='error'?25:10),0)),wordCount:words(clean(p.body)),titleLength:clean(p.title).length,descriptionLength:clean(p.description).length}});
const byIntent:Record<SearchIntent,number>={informational:summaries.filter(p=>p.intent==='informational').length,'commercial-investigation':summaries.filter(p=>p.intent==='commercial-investigation').length,transactional:summaries.filter(p=>p.intent==='transactional').length};
return{generatedAt,totals:{pages:summaries.length,errors:issues.filter(i=>i.severity==='error').length,warnings:issues.filter(i=>i.severity==='warning').length,averageScore:summaries.length?Math.round(summaries.reduce((n,p)=>n+p.score,0)/summaries.length):100,byIntent},evidence:evidenceReport.totals,pages:summaries,issues,byCode:issues.reduce<Record<string,number>>((a,i)=>{a[i.code]=(a[i.code]||0)+1;return a},{})}}
