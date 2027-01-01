import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { enforcePersistentRateLimit } from '@/lib/persistent-rate-limit';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const limited = await enforcePersistentRateLimit(request, { namespace: 'newsletter', limit: 5, windowMs: 60 * 60 * 1000 });
    if (limited) return limited;
    const body = await request.json();
    const { email } = body;

    // Validate email
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address' },
        { status: 400 }
      );
    }

    // Check for duplicate
    const existing = await db.newsletterSubscriber.findUnique({
      where: { email: trimmedEmail },
    });

    if (existing) {
      // If previously unsubscribed, reactivate
      if (!existing.active) {
        await db.newsletterSubscriber.update({
          where: { email: trimmedEmail },
          data: { active: 1 },
        });
        return NextResponse.json(
          { message: 'Welcome back! Your subscription has been reactivated.' },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: 'This email is already subscribed to our newsletter.' },
        { status: 409 }
      );
    }

    // Create new subscriber
    await db.newsletterSubscriber.create({
      data: { email: trimmedEmail },
    });

    return NextResponse.json(
      { message: 'Successfully subscribed to the newsletter!' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again later.' },
      { status: 500 }
    );
  }
}
