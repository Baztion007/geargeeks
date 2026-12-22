import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';

function getClientIP(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';
}
export async function POST(request: NextRequest) {
  try {
    const effectiveToken = request.cookies.get('gs_admin_token')?.value;

    const ip = getClientIP(request);
    if (effectiveToken) {
      adminSecurity.logout(effectiveToken, ip);
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete('gs_admin_token');
    return response;
  } catch {
    return NextResponse.json({ success: true });
  }
}
