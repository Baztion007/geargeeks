import { NextRequest, NextResponse } from 'next/server';
import { adminSecurity } from '@/lib/admin-security';
import { requireAdminSession } from '@/lib/require-admin-session';

function getClientIP(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';
}
export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;

  try {
    const ip = getClientIP(request);
    const loginStatus = adminSecurity.getLoginStatus(ip);
    const ipAllowed = adminSecurity.isIPAllowed(ip);

    return NextResponse.json({
      ip,
      ipAllowed,
      loginAttempts: loginStatus.attempts,
      locked: loginStatus.locked,
      lockoutRemainingMs: loginStatus.remainingMs,
      maxAttempts: 5,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
