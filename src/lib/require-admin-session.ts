import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';

/**
 * Enforce the admin session using only the HttpOnly, same-site session cookie.
 * Session credentials are never accepted from localStorage, request bodies,
 * authorization headers, or URL query parameters.
 */
export async function requireAdminSession(request: NextRequest): Promise<NextResponse | null> {
  const token = request.cookies.get('gs_admin_token')?.value;
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const result = await adminSecurity.validateSession(token, ip);
  if (!result.valid) {
    const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    response.cookies.delete('gs_admin_token');
    return response;
  }

  return null;
}
