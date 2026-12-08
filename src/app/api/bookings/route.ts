import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import { checkAvailability, computeEndDate } from "@/lib/engines/availability";
import { calculateBookingPrice, type DurationType } from "@/lib/engines/pricing";
import { createNotification, logAudit, trackEvent } from "@/lib/audit";
import { sendEmail } from "@/lib/mailer";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") || "auto";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let where: any = {};
  if (user.role === "ADMIN" && scope === "admin") {
    where = {};
  } else if (user.role === "OWNER" || scope === "owner") {
    where = { listing: { ownerId: user.id } };
  } else {
    where = { businessUserId: user.id };
  }

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      listing: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          owner: { include: { profile: true } },
        },
      },
      businessUser: { include: { profile: true, company: true } },
      payments: { orderBy: { createdAt: "desc" } },
      reviews: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ bookings });
}

const createBookingSchema = z.object({
  listingId: z.string().min(1),
  durationType: z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "CUSTOM"]),
  durationUnits: z.number().int().min(1).max(365),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  guestsCount: z.number().int().min(1).max(2000).default(1),
  purpose: z.string().max(400).optional(),
  includeDeposit: z.boolean().default(false),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to request a booking." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const listing = await prisma.listing.findUnique({
      where: { id: d.listingId },
      include: {
        pricingRules: true,
        availabilityBlocks: true,
        bookings: {
          where: { status: { in: ["APPROVED", "PAID", "CONFIRMED"] } },
          select: { id: true, startDate: true, endDate: true, status: true },
        },
        owner: { include: { profile: true } },
      },
    });

    if (!listing || listing.status !== "ACTIVE") {
      return NextResponse.json({ error: "This space is not currently accepting bookings." }, { status: 404 });
    }

    if (d.guestsCount > listing.capacity) {
      return NextResponse.json(
        { error: `Team size (${d.guestsCount}) exceeds maximum capacity (${listing.capacity}).` },
        { status: 400 }
      );
    }

    const startDate = new Date(d.startDate);
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json({ error: "Invalid start date." }, { status: 400 });
    }

    const endDate = d.endDate
      ? new Date(d.endDate)
      : computeEndDate(startDate, d.durationType as DurationType, d.durationUnits);

    const availability = checkAvailability({
      startDate,
      endDate,
      blocks: listing.availabilityBlocks,
      bookings: listing.bookings,
    });

    if (!availability.available) {
      return NextResponse.json({ error: availability.message }, { status: 409 });
    }

    const settingsRows = await prisma.setting.findMany({
      where: { key: { in: ["service_fee_percent", "gst_percent"] } },
    });
    const settingsMap = Object.fromEntries(settingsRows.map((s) => [s.key, Number(s.value)]));

    const breakdown = calculateBookingPrice({
      hourlyPrice: listing.hourlyPrice,
      dailyPrice: listing.dailyPrice,
      weeklyPrice: listing.weeklyPrice,
      monthlyPrice: listing.monthlyPrice,
      securityDeposit: listing.securityDeposit,
      durationType: d.durationType as DurationType,
      durationUnits: d.durationUnits,
      serviceFeePercent: settingsMap.service_fee_percent || 6,
      gstPercent: settingsMap.gst_percent || 18,
      includeDeposit: d.includeDeposit,
      pricingRules: listing.pricingRules,
    });

    const bookingCode = `VNR-${Date.now().toString().slice(-6)}`;

    const booking = await prisma.booking.create({
      data: {
        bookingCode,
        listingId: listing.id,
        businessUserId: user.id,
        durationType: d.durationType,
        durationUnits: d.durationUnits,
        startDate,
        endDate,
        guestsCount: d.guestsCount,
        purpose: d.purpose ? sanitizeText(d.purpose) : null,
        status: "PENDING",
        baseAmount: breakdown.subtotal,
        discountAmount: breakdown.discountAmount,
        serviceFee: breakdown.serviceFee,
        gstAmount: breakdown.gstAmount,
        depositAmount: breakdown.depositAmount,
        totalAmount: breakdown.totalAmount,
        isDemo: false,
      },
      include: { listing: true },
    });

    await createNotification({
      userId: listing.ownerId,
      type: "BOOKING",
      title: `New Booking Request ${bookingCode}`,
      body: `${user.profile?.fullName || user.email} requested ${listing.title} for ${d.durationUnits} ${d.durationType.toLowerCase()} unit(s).`,
      link: "/dashboard/owner?tab=requests",
    });

    await sendEmail({
      to: listing.owner.email,
      subject: `Venora Booking Request ${bookingCode} — ${listing.title}`,
      html: `<p>You have a new booking request for <strong>${listing.title}</strong> (${bookingCode}). Total: INR ${breakdown.totalAmount.toLocaleString("en-IN")}.</p>`,
    });

    await trackEvent({
      eventType: "BOOKING_REQUEST",
      userId: user.id,
      listingId: listing.id,
      meta: { bookingCode, totalAmount: breakdown.totalAmount },
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "BOOKING_CREATED",
      entity: "BOOKING",
      entityId: booking.id,
      metadata: { bookingCode },
    });

    return NextResponse.json({ booking, breakdown }, { status: 201 });
  } catch (err) {
    console.error("POST /api/bookings error:", err);
    return NextResponse.json({ error: "Failed to submit booking request." }, { status: 500 });
  }
}
