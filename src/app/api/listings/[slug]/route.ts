import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import { logAudit, trackEvent } from "@/lib/audit";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const listing = await prisma.listing.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        amenities: true,
        pricingRules: true,
        availabilityBlocks: { orderBy: { startDate: "asc" } },
        bookings: {
          where: { status: { in: ["APPROVED", "PAID", "CONFIRMED"] } },
          select: { id: true, startDate: true, endDate: true, status: true },
        },
        reviews: {
          include: {
            author: { include: { profile: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        owner: { include: { profile: true } },
        verificationRequests: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    await prisma.listing.update({
      where: { id: listing.id },
      data: { viewsCount: { increment: 1 } },
    });

    await trackEvent({
      eventType: "PAGE_VIEW",
      listingId: listing.id,
      meta: { slug: listing.slug },
    });

    const similar = await prisma.listing.findMany({
      where: {
        id: { not: listing.id },
        status: "ACTIVE",
        OR: [{ city: listing.city }, { spaceType: listing.spaceType }],
      },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        amenities: true,
      },
      take: 4,
    });

    let checklist = {
      ownershipProof: listing.isVerified,
      identityKyc: listing.isVerified,
      safetyCompliance: listing.isVerified,
      accuratePhotos: listing.isVerified,
      clearPricing: listing.isVerified,
    };
    if (listing.verificationRequests[0]?.checklistJson) {
      try {
        checklist = JSON.parse(listing.verificationRequests[0].checklistJson);
      } catch {
        // default above
      }
    }

    return NextResponse.json({
      listing: {
        ...listing,
        amenities: listing.amenities.map((a) => a.name),
        owner: {
          id: listing.owner.id,
          name: listing.owner.profile?.fullName || "Venora Host",
          city: listing.owner.profile?.city || listing.city,
          bio: listing.owner.profile?.bio || "Verified commercial space host on Venora.",
          kycStatus: listing.owner.profile?.kycStatus || "VERIFIED",
        },
        verificationChecklist: checklist,
      },
      similar: similar.map((s) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        city: s.city,
        area: s.area,
        spaceType: s.spaceType,
        monthlyPrice: s.monthlyPrice,
        dailyPrice: s.dailyPrice,
        capacity: s.capacity,
        areaSqFt: s.areaSqFt,
        isVerified: s.isVerified,
        avgRating: s.avgRating,
        images: s.images,
      })),
    });
  } catch (err) {
    console.error("GET /api/listings/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load listing." }, { status: 500 });
  }
}

const patchSchema = z.object({
  title: z.string().min(5).max(120).optional(),
  tagline: z.string().max(180).optional(),
  description: z.string().min(20).max(3000).optional(),
  monthlyPrice: z.number().int().min(500).optional(),
  dailyPrice: z.number().int().min(100).optional().nullable(),
  hourlyPrice: z.number().int().min(50).optional().nullable(),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "PAUSED", "REJECTED"]).optional(),
  visibilityTier: z.enum(["STANDARD", "FEATURED", "SPOTLIGHT"]).optional(),
  rules: z.string().max(1500).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const listing = await prisma.listing.findFirst({ where: { OR: [{ slug }, { id: slug }] } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (listing.ownerId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }
    const d = parsed.data;

    // Only admin can directly set ACTIVE on an unverified listing unless it was previously verified
    let nextStatus = d.status;
    if (d.status === "ACTIVE" && !listing.isVerified && user.role !== "ADMIN") {
      nextStatus = "PENDING_REVIEW";
    }

    const updated = await prisma.listing.update({
      where: { id: listing.id },
      data: {
        ...(d.title ? { title: sanitizeText(d.title) } : {}),
        ...(d.tagline !== undefined ? { tagline: sanitizeText(d.tagline) } : {}),
        ...(d.description ? { description: sanitizeText(d.description) } : {}),
        ...(d.monthlyPrice ? { monthlyPrice: d.monthlyPrice } : {}),
        ...(d.dailyPrice !== undefined ? { dailyPrice: d.dailyPrice } : {}),
        ...(d.hourlyPrice !== undefined ? { hourlyPrice: d.hourlyPrice } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
        ...(d.visibilityTier ? { visibilityTier: d.visibilityTier } : {}),
        ...(d.rules !== undefined ? { rules: sanitizeText(d.rules) } : {}),
      },
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "LISTING_UPDATED",
      entity: "LISTING",
      entityId: listing.id,
      metadata: d,
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("PATCH /api/listings/[slug] error:", err);
    return NextResponse.json({ error: "Failed to update listing." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const listing = await prisma.listing.findFirst({ where: { OR: [{ slug }, { id: slug }] } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (listing.ownerId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    await prisma.listing.delete({ where: { id: listing.id } });
    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "LISTING_DELETED",
      entity: "LISTING",
      entityId: listing.id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/listings/[slug] error:", err);
    return NextResponse.json({ error: "Failed to delete listing." }, { status: 500 });
  }
}
