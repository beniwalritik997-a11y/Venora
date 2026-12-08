import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ownerFilter = auth.user.role === "ADMIN" ? {} : { ownerId: auth.user.id };

  const [listings, payouts, bookings, enquiries, verifications, reviews] = await Promise.all([
    prisma.listing.findMany({
      where: ownerFilter,
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, amenities: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payout.findMany({
      where: auth.user.role === "ADMIN" ? {} : { ownerId: auth.user.id },
      include: { booking: { include: { listing: { select: { title: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      where: auth.user.role === "ADMIN" ? {} : { listing: { ownerId: auth.user.id } },
      select: { id: true, status: true, totalAmount: true, createdAt: true },
    }),
    prisma.enquiry.count({
      where: auth.user.role === "ADMIN" ? {} : { listing: { ownerId: auth.user.id } },
    }),
    prisma.verificationRequest.findMany({
      where: auth.user.role === "ADMIN" ? {} : { ownerId: auth.user.id },
      include: {
        listing: { select: { id: true, title: true, slug: true, isVerified: true, status: true } },
        documents: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.review.findMany({
      where: auth.user.role === "ADMIN" ? {} : { listing: { ownerId: auth.user.id } },
      include: {
        listing: { select: { title: true, slug: true } },
        author: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const totalViews = listings.reduce((sum, l) => sum + l.viewsCount, 0);
  const settledEarnings = payouts
    .filter((p) => p.status === "SETTLED")
    .reduce((sum, p) => sum + p.netAmount, 0);
  const pendingEarnings = payouts
    .filter((p) => p.status !== "SETTLED")
    .reduce((sum, p) => sum + p.netAmount, 0);
  const pendingRequests = bookings.filter((b) => b.status === "PENDING").length;
  const confirmedCount = bookings.filter((b) => ["PAID", "CONFIRMED", "COMPLETED"].includes(b.status)).length;
  const occupancyEstimate = listings.length > 0 ? Math.min(95, Math.round((confirmedCount / Math.max(1, listings.length * 2)) * 100)) : 0;

  return NextResponse.json({
    summary: {
      totalListings: listings.length,
      verifiedListings: listings.filter((l) => l.isVerified).length,
      totalViews,
      enquiriesCount: enquiries,
      pendingRequests,
      settledEarnings,
      pendingEarnings,
      occupancyEstimate,
    },
    listings,
    payouts,
    verifications,
    reviews,
  });
}
