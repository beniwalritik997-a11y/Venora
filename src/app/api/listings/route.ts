import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import { slugify } from "@/lib/utils";
import { haversineDistanceKm, DELHI_NCR_CITIES } from "@/lib/engines/geo";
import { checkAvailability } from "@/lib/engines/availability";
import { createNotification, logAudit, trackEvent } from "@/lib/audit";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() || "";
    const city = url.searchParams.get("city")?.trim() || "";
    const spaceType = url.searchParams.get("spaceType")?.trim() || "";
    const duration = (url.searchParams.get("duration") || "MONTHLY").toUpperCase();
    const minPrice = Number(url.searchParams.get("minPrice") || 0);
    const maxPrice = Number(url.searchParams.get("maxPrice") || 0);
    const minCapacity = Number(url.searchParams.get("minCapacity") || 0);
    const minArea = Number(url.searchParams.get("minArea") || 0);
    const verifiedOnly = url.searchParams.get("verifiedOnly") === "true";
    const amenitiesParam = url.searchParams.get("amenities") || "";
    const amenitiesList = amenitiesParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const startDateStr = url.searchParams.get("startDate");
    const endDateStr = url.searchParams.get("endDate");
    const sort = url.searchParams.get("sort") || "featured";
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 12)));
    const ownerOnly = url.searchParams.get("ownerOnly") === "true";
    const includeAll = url.searchParams.get("includeAll") === "true";

    const sessionUser = await getSessionUser();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};

    if (ownerOnly && sessionUser) {
      where.ownerId = sessionUser.id;
    } else if (includeAll && sessionUser?.role === "ADMIN") {
      // Admin sees all statuses
    } else {
      where.status = "ACTIVE";
    }

    if (city && city !== "ALL") {
      where.city = city;
    }
    if (spaceType && spaceType !== "ALL") {
      where.spaceType = spaceType;
    }
    if (verifiedOnly) {
      where.isVerified = true;
    }
    if (minCapacity > 0) {
      where.capacity = { gte: minCapacity };
    }
    if (minArea > 0) {
      where.areaSqFt = { gte: minArea };
    }
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { tagline: { contains: q } },
        { description: { contains: q } },
        { area: { contains: q } },
        { city: { contains: q } },
        { address: { contains: q } },
      ];
    }

    const rawListings = await prisma.listing.findMany({
      where,
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        amenities: true,
        availabilityBlocks: true,
        bookings: {
          where: { status: { in: ["APPROVED", "PAID", "CONFIRMED"] } },
          select: { id: true, startDate: true, endDate: true, status: true },
        },
        owner: { include: { profile: true } },
      },
    });

    const refLat = Number(url.searchParams.get("lat")) || (city && DELHI_NCR_CITIES[city]?.latitude) || 28.6139;
    const refLng = Number(url.searchParams.get("lng")) || (city && DELHI_NCR_CITIES[city]?.longitude) || 77.209;

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;

    const enriched = rawListings
      .map((item) => {
        const activePrice =
          duration === "HOURLY"
            ? item.hourlyPrice || Math.round((item.dailyPrice || item.monthlyPrice / 22) / 8)
            : duration === "DAILY"
            ? item.dailyPrice || Math.round(item.monthlyPrice / 22)
            : duration === "WEEKLY"
            ? item.weeklyPrice || Math.round((item.dailyPrice || item.monthlyPrice / 22) * 5.5)
            : item.monthlyPrice;

        const distanceKm = haversineDistanceKm(refLat, refLng, item.latitude, item.longitude);
        return { item, activePrice, distanceKm };
      })
      .filter(({ item, activePrice }) => {
        if (minPrice > 0 && activePrice < minPrice) return false;
        if (maxPrice > 0 && activePrice > maxPrice) return false;
        if (amenitiesList.length > 0) {
          const itemAmenityNames = new Set(item.amenities.map((a) => a.name));
          if (!amenitiesList.every((a) => itemAmenityNames.has(a))) return false;
        }
        if (startDate && endDate && !Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime())) {
          const avail = checkAvailability({
            startDate,
            endDate,
            blocks: item.availabilityBlocks,
            bookings: item.bookings,
          });
          if (!avail.available) return false;
        }
        return true;
      });

    enriched.sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.activePrice - b.activePrice;
        case "price_desc":
          return b.activePrice - a.activePrice;
        case "rating":
          return b.item.avgRating - a.item.avgRating;
        case "distance":
          return a.distanceKm - b.distanceKm;
        case "newest":
          return b.item.createdAt.getTime() - a.item.createdAt.getTime();
        default: {
          const tierScore = (t: string) => (t === "SPOTLIGHT" ? 3 : t === "FEATURED" ? 2 : 1);
          const diff = tierScore(b.item.visibilityTier) - tierScore(a.item.visibilityTier);
          if (diff !== 0) return diff;
          return Number(b.item.isVerified) - Number(a.item.isVerified) || b.item.avgRating - a.item.avgRating;
        }
      }
    });

    if (q || city || spaceType) {
      await trackEvent({
        eventType: "SEARCH",
        userId: sessionUser?.id,
        meta: { q, city, spaceType, count: enriched.length },
      });
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = enriched.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      listings: slice.map(({ item, activePrice, distanceKm }) => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        tagline: item.tagline,
        spaceType: item.spaceType,
        city: item.city,
        area: item.area,
        address: item.address,
        latitude: item.latitude,
        longitude: item.longitude,
        areaSqFt: item.areaSqFt,
        capacity: item.capacity,
        hourlyPrice: item.hourlyPrice,
        dailyPrice: item.dailyPrice,
        weeklyPrice: item.weeklyPrice,
        monthlyPrice: item.monthlyPrice,
        securityDeposit: item.securityDeposit,
        activePrice,
        distanceKm,
        status: item.status,
        isVerified: item.isVerified,
        visibilityTier: item.visibilityTier,
        avgRating: item.avgRating,
        reviewCount: item.reviewCount,
        viewsCount: item.viewsCount,
        isDemo: item.isDemo,
        images: item.images,
        amenities: item.amenities.map((a) => a.name),
        ownerName: item.owner.profile?.fullName || "Venora Host",
      })),
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    console.error("GET /api/listings error:", err);
    return NextResponse.json({ error: "Failed to load listings." }, { status: 500 });
  }
}

const createListingSchema = z.object({
  title: z.string().min(5).max(120),
  tagline: z.string().max(180).optional(),
  description: z.string().min(20).max(3000),
  spaceType: z.enum(["OFFICE", "COWORKING", "SHOP", "KIOSK", "WAREHOUSE", "STUDIO", "EVENT_POPUP", "MEETING_ROOM"]),
  city: z.enum(["Delhi", "Gurugram", "Noida", "Faridabad", "Ghaziabad", "Sonipat"]),
  area: z.string().min(2).max(100),
  address: z.string().min(5).max(250),
  pincode: z.string().max(12).optional(),
  latitude: z.number().min(27).max(30),
  longitude: z.number().min(76).max(78.5),
  areaSqFt: z.number().int().min(30).max(100000),
  capacity: z.number().int().min(1).max(2000),
  hourlyPrice: z.number().int().min(50).optional().nullable(),
  dailyPrice: z.number().int().min(100).optional().nullable(),
  weeklyPrice: z.number().int().min(500).optional().nullable(),
  monthlyPrice: z.number().int().min(1000),
  securityDeposit: z.number().int().min(0).default(0),
  minDurationType: z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY"]).default("DAILY"),
  minDurationValue: z.number().int().min(1).default(1),
  rules: z.string().max(1500).optional(),
  cancellationPolicy: z.enum(["FLEXIBLE", "MODERATE", "STRICT"]).default("FLEXIBLE"),
  visibilityTier: z.enum(["STANDARD", "FEATURED", "SPOTLIGHT"]).default("STANDARD"),
  images: z.array(z.string().min(1)).min(1).max(12),
  amenities: z.array(z.string()).default([]),
  documents: z
    .array(
      z.object({
        docType: z.string(),
        fileName: z.string(),
        fileUrl: z.string(),
      })
    )
    .default([]),
  submitForReview: z.boolean().default(true),
});

export async function POST(req: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid listing fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const baseSlug = slugify(`${d.title}-${d.city}`);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const listing = await prisma.listing.create({
      data: {
        ownerId: auth.user.id,
        slug: uniqueSlug,
        title: sanitizeText(d.title),
        tagline: d.tagline ? sanitizeText(d.tagline) : null,
        description: sanitizeText(d.description),
        spaceType: d.spaceType,
        city: d.city,
        area: sanitizeText(d.area),
        address: sanitizeText(d.address),
        pincode: d.pincode ? sanitizeText(d.pincode) : null,
        latitude: d.latitude,
        longitude: d.longitude,
        areaSqFt: d.areaSqFt,
        capacity: d.capacity,
        hourlyPrice: d.hourlyPrice ?? null,
        dailyPrice: d.dailyPrice ?? null,
        weeklyPrice: d.weeklyPrice ?? null,
        monthlyPrice: d.monthlyPrice,
        securityDeposit: d.securityDeposit,
        minDurationType: d.minDurationType,
        minDurationValue: d.minDurationValue,
        rules: d.rules ? sanitizeText(d.rules) : null,
        cancellationPolicy: d.cancellationPolicy,
        visibilityTier: d.visibilityTier,
        status: d.submitForReview ? "PENDING_REVIEW" : "DRAFT",
        isVerified: false,
        isDemo: false,
        images: {
          create: d.images.map((url, idx) => ({
            url,
            caption: `${sanitizeText(d.title)} view ${idx + 1}`,
            sortOrder: idx,
          })),
        },
        amenities: {
          create: Array.from(new Set(d.amenities)).map((name) => ({ name: sanitizeText(name) })),
        },
      },
      include: { images: true, amenities: true },
    });

    if (d.submitForReview) {
      await prisma.verificationRequest.create({
        data: {
          listingId: listing.id,
          ownerId: auth.user.id,
          status: "PENDING",
          checklistJson: JSON.stringify({
            ownershipProof: false,
            identityKyc: false,
            safetyCompliance: false,
            accuratePhotos: false,
            clearPricing: false,
          }),
          documents: {
            create:
              d.documents.length > 0
                ? d.documents.map((doc) => ({
                    docType: doc.docType,
                    fileName: sanitizeText(doc.fileName),
                    fileUrl: doc.fileUrl,
                  }))
                : [
                    {
                      docType: "OWNERSHIP_DEED",
                      fileName: "host-declaration.pdf",
                      fileUrl: "/images/spaces/office.svg",
                    },
                  ],
          },
        },
      });

      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: "VERIFICATION",
          title: "New Listing Awaiting Verification",
          body: `${listing.title} in ${listing.city} was submitted by ${auth.user.profile?.fullName || auth.user.email}.`,
          link: "/dashboard/admin?tab=verification",
        });
      }
    }

    await logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "LISTING_CREATED",
      entity: "LISTING",
      entityId: listing.id,
      metadata: { title: listing.title, city: listing.city },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("POST /api/listings error:", err);
    return NextResponse.json({ error: "Failed to create listing." }, { status: 500 });
  }
}
