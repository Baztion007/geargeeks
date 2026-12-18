import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';

/**
 * Enforce the same server-side admin session used by the admin login.
 * Prefer the HttpOnly cookie; allow Bearer tokens for trusted API clients.
 * Never accept session tokens in URL query parameters.
 */
export async function requireAdminSession(request: NextRequest): Promise<NextResponse | null> {
  const cookieToken = request.cookies.get('gs_admin_token')?.value;
  const authorization = request.headers.get('authorization');
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = cookieToken || bearerToken;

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
