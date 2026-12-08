import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import { canTransitionBooking, type BookingStatus, type UserRole } from "@/lib/engines/booking-state";
import { calculateBookingPrice, calculateCancellationRefund, type DurationType } from "@/lib/engines/pricing";
import { checkAvailability, computeEndDate } from "@/lib/engines/availability";
import { createNotification, logAudit, trackEvent } from "@/lib/audit";
import { sendEmail } from "@/lib/mailer";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ id }, { bookingCode: id }] },
    include: {
      listing: { include: { images: true, owner: { include: { profile: true } } } },
      businessUser: { include: { profile: true, company: true } },
      payments: true,
      payouts: true,
      reviews: true,
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const isOwner = booking.listing.ownerId === user.id;
  const isSeeker = booking.businessUserId === user.id;
  if (!isOwner && !isSeeker && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({ booking });
}

const patchBookingSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "COUNTER", "CANCEL", "RESCHEDULE", "COMPLETE"]),
  note: z.string().max(500).optional(),
  counterPrice: z.number().int().positive().optional(),
  newStartDate: z.string().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        listing: {
          include: {
            availabilityBlocks: true,
            bookings: {
              where: { status: { in: ["APPROVED", "PAID", "CONFIRMED"] } },
              select: { id: true, startDate: true, endDate: true, status: true },
            },
            owner: true,
          },
        },
        businessUser: true,
        payments: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const isOwner = booking.listing.ownerId === user.id;
    const isSeeker = booking.businessUserId === user.id;
    const isAdmin = user.role === "ADMIN";
    if (!isOwner && !isSeeker && !isAdmin) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking action." }, { status: 400 });
    }

    const { action, note, counterPrice, newStartDate } = parsed.data;
    const actorRole: UserRole = isAdmin ? "ADMIN" : isOwner ? "OWNER" : "BUSINESS";

    if (action === "RESCHEDULE") {
      if (!isSeeker && !isAdmin) {
        return NextResponse.json({ error: "Only the booking seeker or admin can reschedule." }, { status: 403 });
      }
      if (!newStartDate) {
        return NextResponse.json({ error: "New start date is required." }, { status: 400 });
      }
      const nextStart = new Date(newStartDate);
      if (Number.isNaN(nextStart.getTime())) {
        return NextResponse.json({ error: "Invalid new start date." }, { status: 400 });
      }
      const nextEnd = computeEndDate(nextStart, booking.durationType as DurationType, booking.durationUnits);
      const avail = checkAvailability({
        startDate: nextStart,
        endDate: nextEnd,
        blocks: booking.listing.availabilityBlocks.filter((b) => b.bookingId !== booking.id),
        bookings: booking.listing.bookings,
        excludeBookingId: booking.id,
      });
      if (!avail.available) {
        return NextResponse.json({ error: avail.message }, { status: 409 });
      }

      const updated = await prisma.booking.update({
        where: { id: booking.id },
        data: {
          startDate: nextStart,
          endDate: nextEnd,
          status: booking.status === "CONFIRMED" || booking.status === "PAID" ? "PENDING" : booking.status,
          ownerNotes: "Reschedule requested by seeker.",
        },
      });
      await prisma.availabilityBlock.updateMany({
        where: { bookingId: booking.id },
        data: { startDate: nextStart, endDate: nextEnd },
      });

      await createNotification({
        userId: booking.listing.ownerId,
        type: "BOOKING",
        title: `Booking ${booking.bookingCode} Rescheduled`,
        body: `Dates updated to ${nextStart.toDateString()} - ${nextEnd.toDateString()}.`,
        link: "/dashboard/owner?tab=requests",
      });

      return NextResponse.json({ booking: updated });
    }

    const targetStatusMap: Record<string, BookingStatus> = {
      APPROVE: "APPROVED",
      REJECT: "REJECTED",
      COUNTER: "COUNTERED",
      CANCEL: "CANCELLED",
      COMPLETE: "COMPLETED",
    };
    const targetStatus = targetStatusMap[action];

    const check = canTransitionBooking(booking.status as BookingStatus, targetStatus, actorRole);
    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }

    // Re-check availability when owner approves
    if (action === "APPROVE") {
      const avail = checkAvailability({
        startDate: booking.startDate,
        endDate: booking.endDate,
        blocks: booking.listing.availabilityBlocks,
        bookings: booking.listing.bookings,
        excludeBookingId: booking.id,
      });
      if (!avail.available) {
        return NextResponse.json({ error: avail.message }, { status: 409 });
      }
    }

    let extraData: Record<string, unknown> = {};

    if (action === "COUNTER") {
      if (!counterPrice) {
        return NextResponse.json({ error: "Counter offer price is required." }, { status: 400 });
      }
      const recalculated = calculateBookingPrice({
        monthlyPrice: counterPrice,
        dailyPrice: counterPrice,
        hourlyPrice: counterPrice,
        weeklyPrice: counterPrice,
        durationType: booking.durationType as DurationType,
        durationUnits: 1,
        includeDeposit: booking.depositAmount > 0,
        securityDeposit: booking.depositAmount,
      });
      extraData = {
        counterPrice,
        counterMessage: note ? sanitizeText(note) : "Owner proposed a custom rate.",
        baseAmount: counterPrice,
        discountAmount: 0,
        serviceFee: recalculated.serviceFee,
        gstAmount: recalculated.gstAmount,
        totalAmount: recalculated.totalAmount,
      };
    }

    if (action === "CANCEL") {
      const capturedPayment = booking.payments.find((p) => p.status === "CAPTURED");
      let refundAmount = 0;
      let cancellationExplanation = "Cancelled prior to payment.";
      if (capturedPayment) {
        const calc = calculateCancellationRefund({
          policy: booking.listing.cancellationPolicy,
          paidAmount: capturedPayment.amount,
          depositAmount: booking.depositAmount,
          startDate: booking.startDate,
        });
        refundAmount = calc.refundAmount;
        cancellationExplanation = calc.explanation;
        await prisma.payment.update({
          where: { id: capturedPayment.id },
          data: { status: "REFUNDED" },
        });
      }
      await prisma.availabilityBlock.deleteMany({ where: { bookingId: booking.id } });
      extraData = {
        cancellationReason: note ? `${sanitizeText(note)} (${cancellationExplanation})` : cancellationExplanation,
        refundAmount,
      };
    }

    if (action === "COMPLETE") {
      await prisma.payout.updateMany({
        where: { bookingId: booking.id },
        data: { status: "SETTLED", settledAt: new Date(), reference: `UTR-${Date.now().toString().slice(-6)}` },
      });
      await trackEvent({
        eventType: "BOOKING_COMPLETED",
        userId: booking.businessUserId,
        listingId: booking.listingId,
        meta: { bookingCode: booking.bookingCode, totalAmount: booking.totalAmount },
      });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: targetStatus,
        ...(note && action !== "CANCEL" && action !== "COUNTER" ? { ownerNotes: sanitizeText(note) } : {}),
        ...extraData,
      },
    });

    const recipientId = isOwner ? booking.businessUserId : booking.listing.ownerId;
    const recipientEmail = isOwner ? booking.businessUser.email : booking.listing.owner.email;

    await createNotification({
      userId: recipientId,
      type: "BOOKING",
      title: `Booking ${booking.bookingCode} is now ${targetStatus}`,
      body:
        action === "APPROVE"
          ? `Approved! Complete payment to confirm ${booking.listing.title}.`
          : action === "COUNTER"
          ? `Host proposed a counter price of INR ${counterPrice?.toLocaleString("en-IN")}.`
          : `Status updated to ${targetStatus}.`,
      link: isOwner ? "/dashboard/business?tab=bookings" : "/dashboard/owner?tab=requests",
    });

    await sendEmail({
      to: recipientEmail,
      subject: `Venora Booking ${booking.bookingCode} — ${targetStatus}`,
      html: `<p>Your booking <strong>${booking.bookingCode}</strong> for <strong>${booking.listing.title}</strong> is now <strong>${targetStatus}</strong>.</p>`,
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: `BOOKING_${action}`,
      entity: "BOOKING",
      entityId: booking.id,
      metadata: { targetStatus },
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error("PATCH /api/bookings/[id] error:", err);
    return NextResponse.json({ error: "Failed to update booking." }, { status: 500 });
  }
}
