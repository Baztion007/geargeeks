import { NextRequest, NextResponse } from 'next/server';
import { products } from '@/data/products';
import { categories } from '@/data/categories';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts } from '@/data/blog-posts';
import { requireAdminSession } from '@/lib/require-admin-session';
import { buildSeoQualityReport } from '@/lib/seo-quality';
export async function GET(request:NextRequest){
 const unauthorized=await requireAdminSession(request);
 if(unauthorized)return unauthorized;
 return NextResponse.json(buildSeoQualityReport({products,categories,guides:buyingGuides,posts:blogPosts}),{headers:{'Cache-Control':'private, no-store, max-age=0'}});
}