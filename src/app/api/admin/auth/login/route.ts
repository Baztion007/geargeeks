import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';
import { enforcePersistentRateLimit } from '@/lib/persistent-rate-limit';

function getClientIP(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';
}
export async function POST(request: NextRequest) {
  try {
    const limited = await enforcePersistentRateLimit(request, { namespace: 'admin-login', limit: 5, windowMs: 15 * 60 * 1000 });
    if (limited) return limited;
    const body = await request.json();
    const { password } = body;

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Password is required' },
        { status: 400 }
      );
    }

    const ip = getClientIP(request);
    const result = await adminSecurity.login(password, ip);

    if (result.success) {
      const response = NextResponse.json({ success: true });

      // Set token as httpOnly cookie as well for defense in depth
      response.cookies.set('gs_admin_token', result.token!, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 4 * 60 * 60, // 4 hours
        path: '/',
      });

      return response;
    }

    const statusCode = result.lockoutRemainingMs ? 429 : 401;
    return NextResponse.json(
      {
        success: false,
        error: result.error,
        lockoutRemainingMs: result.lockoutRemainingMs,
      },
      { status: statusCode }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request' },
      { status: 400 }
    );
  }
}
