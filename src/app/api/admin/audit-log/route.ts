import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';
import { requireAdminSession } from '@/lib/require-admin-session';

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIP = request.headers.get('x-real-ip');
  if (realIP) return realIP.trim();
  return 'unknown';
}

export async function GET(request: NextRequest) {
  try {
    const unauthorized = await requireAdminSession(request);
    if (unauthorized) return unauthorized;

    const url = new URL(request.url);

    const limit = parseInt(url.searchParams.get('limit') || '50');
    const logs = adminSecurity.getAuditLog(limit);

    return NextResponse.json({ logs });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
