import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';

function getClientIP(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';
}
export async function POST(request: NextRequest) {
  try {
    const effectiveToken = request.cookies.get('gs_admin_token')?.value;

    if (!effectiveToken) {
      return NextResponse.json(
        { valid: false, reason: 'No token provided' },
        { status: 401 }
      );
    }

    const ip = getClientIP(request);
    const result = await adminSecurity.validateSession(effectiveToken, ip);

    if (result.valid) {
      const response = NextResponse.json({ valid: true });

      // Refresh the cookie too
      if (result.refreshedToken) {
        response.cookies.set('gs_admin_token', result.refreshedToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 4 * 60 * 60,
          path: '/',
        });
      }

      return response;
    }

    // Clear invalid cookies
    const response = NextResponse.json(
      { valid: false, reason: result.reason },
      { status: 401 }
    );
    response.cookies.delete('gs_admin_token');
    return response;
  } catch {
    return NextResponse.json(
      { valid: false, reason: 'Invalid request' },
      { status: 400 }
    );
  }
}
