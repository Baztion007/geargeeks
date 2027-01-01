import { NextRequest, NextResponse } from 'next/server';
import { products } from '@/data/products';
import { categories } from '@/data/categories';
import { brands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts } from '@/data/blog-posts';
import { buildInternalDiscoveryGraph } from '@/lib/internal-discovery-graph';
import { requireAdminSession } from '@/lib/require-admin-session';
export async function GET(request: NextRequest) {
 const unauthorized=await requireAdminSession(request); if(unauthorized)return unauthorized;
 try { return NextResponse.json(buildInternalDiscoveryGraph({products,categories,brands,guides:buyingGuides,posts:blogPosts}),{headers:{'Cache-Control':'private, no-store, max-age=0'}}); }
 catch { return NextResponse.json({error:'Internal discovery report is temporarily unavailable.'},{status:503,headers:{'Cache-Control':'private, no-store, max-age=0'}}); }
}
