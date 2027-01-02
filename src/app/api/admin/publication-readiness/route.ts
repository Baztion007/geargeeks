import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { buildPublicationReadinessReport } from '@/lib/publication-readiness';
import { requireAdminSession } from '@/lib/require-admin-session';
import type { BlogPost, Brand, Category, Product, EditorialSource } from '@/lib/types';
const headers={'Cache-Control':'private, no-store, max-age=0'};
function merge<T extends {slug:string}>(base:T[],live:T[]):T[]{const records=new Map(base.map(x=>[x.slug,x]));for(const item of live)records.set(item.slug,{...records.get(item.slug),...item});return [...records.values()];}
function parseJsonArray<T>(value:unknown):T[]{if(Array.isArray(value))return value as T[];if(typeof value==='string'){try{const parsed:unknown=JSON.parse(value);return Array.isArray(parsed)?parsed as T[]:[];}catch{return [];}}return [];}
function parsePost(value:unknown):BlogPost{const row=value as Record<string,unknown>;return {...row,tags:parseJsonArray<string>(row.tags),sources:parseJsonArray<EditorialSource>(row.sources)} as unknown as BlogPost;}
export async function GET(request:NextRequest){
 const unauthorized=await requireAdminSession(request);if(unauthorized)return unauthorized;
 try{
  const [pr,cr,br,ar]=await Promise.all([db.product.findMany(),db.categoryDB.findMany(),db.brandDB.findMany(),db.blogPost.findMany()]);
  const products=merge(staticProducts,pr as unknown as Product[]);
  const categories=merge(staticCategories,cr as unknown as Category[]);
  const brands=merge(staticBrands,br as unknown as Brand[]);
  const posts=merge(staticPosts,ar.map(parsePost));
  return NextResponse.json(buildPublicationReadinessReport({products,categories,brands,guides:buyingGuides,posts}),{headers});
 }catch(error){console.error('Publication readiness report failed:',error);return NextResponse.json({error:'Publication readiness report is temporarily unavailable.'},{status:503,headers});}
}