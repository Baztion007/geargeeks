import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { enforcePersistentRateLimit } from '@/lib/persistent-rate-limit';
import { readBoundedJson } from '@/lib/api-request-guard';

// GET /api/reviews?productSlug=xxx
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const productSlug = searchParams.get('productSlug');

  if (!productSlug) {
    return NextResponse.json(
      { error: 'productSlug query parameter is required' },
      { status: 400 }
    );
  }

  try {
    if (productSlug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(productSlug)) return NextResponse.json({ error: 'Invalid product slug.' }, { status: 400 });
    const reviews = await db.userReview.findMany({ where: { productSlug }, orderBy: [{ helpful: 'desc' }, { createdAt: 'desc' }], take: 100 });
    return NextResponse.json({ reviews }, { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' } });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: NextRequest) {
  try {
    const limited = await enforcePersistentRateLimit(request, { namespace: 'review-submit', limit: 3, windowMs: 24 * 60 * 60 * 1000 });
    if (limited) return limited;
    const parsed = await readBoundedJson(request, 12000);
    if (!parsed.ok) return parsed.response;
    const { productSlug, author, rating, title, content, pros, cons } = parsed.data;

    if (typeof productSlug !== 'string' || typeof author !== 'string' || rating === undefined || typeof title !== 'string' || typeof content !== 'string') {
      return NextResponse.json(
        { error: 'Missing required fields: productSlug, author, rating, title, content' },
        { status: 400 }
      );
    }

    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json(
        { error: 'Rating must be a number between 1 and 5' },
        { status: 400 }
      );
    }

    if (productSlug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(productSlug)) return NextResponse.json({ error: 'Choose a valid product.' }, { status: 400 });
    if (author.trim().length < 2 || author.trim().length > 100) {
      return NextResponse.json(
        { error: 'Author name must be between 2 and 100 characters' },
        { status: 400 }
      );
    }

    if (title.trim().length < 3 || title.trim().length > 200) {
      return NextResponse.json(
        { error: 'Title must be between 3 and 200 characters' },
        { status: 400 }
      );
    }

    if (content.trim().length < 10 || content.trim().length > 5000) {
      return NextResponse.json(
        { error: 'Content must be between 10 and 5000 characters' },
        { status: 400 }
      );
    }

    if ((pros !== undefined && typeof pros !== 'string') || (cons !== undefined && typeof cons !== 'string') || (typeof pros === 'string' && pros.length > 2000) || (typeof cons === 'string' && cons.length > 2000)) return NextResponse.json({ error: 'Pros and cons must be text up to 2,000 characters.' }, { status: 400 });
    const review = await db.userReview.create({
      data: {
        productSlug,
        author: author.trim(),
        rating: ratingNum,
        title: title.trim(),
        content: content.trim(),
        pros: typeof pros === 'string' ? pros.trim() || null : null,
        cons: typeof cons === 'string' ? cons.trim() || null : null,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    );
  }
}

// PATCH /api/reviews/helpful - Mark a review as helpful
export async function PATCH(request: NextRequest) {
  try {
    const limited = await enforcePersistentRateLimit(request, { namespace: 'review-helpful', limit: 20, windowMs: 60 * 60 * 1000 });
    if (limited) return limited;
    const parsed = await readBoundedJson(request, 2048);
    if (!parsed.ok) return parsed.response;
    const { reviewId } = parsed.data;

    if (typeof reviewId !== 'string' || !reviewId.trim() || reviewId.length > 160) {
      return NextResponse.json(
        { error: 'reviewId is required' },
        { status: 400 }
      );
    }

    const review = await db.userReview.update({
      where: { id: reviewId.trim() },
      data: { helpful: { increment: 1 } },
    });

    return NextResponse.json({ review });
  } catch (error) {
    console.error('Error updating review helpfulness:', error);
    return NextResponse.json(
      { error: 'Failed to update review' },
      { status: 500 }
    );
  }
}
