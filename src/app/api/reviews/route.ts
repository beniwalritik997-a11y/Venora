import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { createNotification } from "@/lib/audit";

const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(5).max(1500),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Rating (1-5) and review comment required." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { listing: true, reviews: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (booking.businessUserId !== user.id) {
      return NextResponse.json({ error: "Only the booking seeker can review this stay." }, { status: 403 });
    }
    if (booking.status !== "COMPLETED") {
      return NextResponse.json({ error: "Reviews can only be submitted after booking completion." }, { status: 400 });
    }
    if (booking.reviews.length > 0) {
      return NextResponse.json({ error: "You have already reviewed this booking." }, { status: 409 });
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        listingId: booking.listingId,
        authorId: user.id,
        rating: parsed.data.rating,
        title: parsed.data.title ? sanitizeText(parsed.data.title) : null,
        comment: sanitizeText(parsed.data.comment),
        isDemo: false,
      },
    });

    // Aggregate average rating
    const agg = await prisma.review.aggregate({
      where: { listingId: booking.listingId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.listing.update({
      where: { id: booking.listingId },
      data: {
        avgRating: Number((agg._avg.rating || 0).toFixed(1)),
        reviewCount: agg._count.rating,
      },
    });

    await createNotification({
      userId: booking.listing.ownerId,
      type: "SYSTEM",
      title: `New ${parsed.data.rating}★ Review on ${booking.listing.title}`,
      body: sanitizeText(parsed.data.comment).slice(0, 120),
      link: "/dashboard/owner?tab=reviews",
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}

const replySchema = z.object({
  reviewId: z.string().min(1),
  reply: z.string().min(2).max(1000),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Reply text required." }, { status: 400 });
    }

    const review = await prisma.review.findUnique({
      where: { id: parsed.data.reviewId },
      include: { listing: true },
    });
    if (!review) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }
    if (review.listing.ownerId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const updated = await prisma.review.update({
      where: { id: review.id },
      data: {
        ownerReply: sanitizeText(parsed.data.reply),
        repliedAt: new Date(),
      },
    });

    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("PATCH /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to post reply." }, { status: 500 });
  }
}
