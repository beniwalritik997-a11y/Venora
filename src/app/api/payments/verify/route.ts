import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification, logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/mailer";

const schema = z.object({
  paymentRecordId: z.string().min(1),
  orderId: z.string().min(1),
  paymentId: z.string().optional(),
  signature: z.string().optional(),
  simulateFail: z.boolean().default(false),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: parsed.data.paymentRecordId },
      include: {
        booking: {
          include: {
            listing: { include: { owner: true } },
            businessUser: true,
          },
        },
      },
    });

    if (!payment || (payment.userId !== user.id && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    if (parsed.data.simulateFail) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ error: "Simulated payment failure triggered. Please retry." }, { status: 402 });
    }

    if (payment.provider === "RAZORPAY" && process.env.RAZORPAY_KEY_SECRET) {
      const expectedSig = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${parsed.data.orderId}|${parsed.data.paymentId || ""}`)
        .digest("hex");
      if (expectedSig !== parsed.data.signature) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
        return NextResponse.json({ error: "Razorpay signature verification failed." }, { status: 400 });
      }
    }

    const invoiceNumber = `INV-VNR-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    const capturedPaymentId = parsed.data.paymentId || `pay_mock_${Date.now()}`;

    const ownerCommissionPct = Number(
      (await prisma.setting.findUnique({ where: { key: "owner_commission_percent" } }))?.value || 4
    );
    const gross = Math.max(0, payment.booking.baseAmount - payment.booking.discountAmount);
    const platformFee = Math.round((gross * ownerCommissionPct) / 100);
    const netAmount = Math.max(0, gross - platformFee);

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "CAPTURED",
          paymentId: capturedPaymentId,
          invoiceNumber,
        },
      }),
      prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: "CONFIRMED" },
      }),
      prisma.availabilityBlock.create({
        data: {
          listingId: payment.booking.listingId,
          startDate: payment.booking.startDate,
          endDate: payment.booking.endDate,
          reason: "BOOKED",
          bookingId: payment.bookingId,
        },
      }),
      prisma.payout.create({
        data: {
          bookingId: payment.bookingId,
          ownerId: payment.booking.listing.ownerId,
          grossAmount: gross,
          platformFee,
          netAmount,
          status: "PENDING",
        },
      }),
    ]);

    await createNotification({
      userId: payment.booking.listing.ownerId,
      type: "PAYMENT",
      title: `Payment Received for ${payment.booking.bookingCode}`,
      body: `Booking confirmed! Net host payout of INR ${netAmount.toLocaleString("en-IN")} scheduled.`,
      link: "/dashboard/owner?tab=earnings",
    });

    await createNotification({
      userId: payment.booking.businessUserId,
      type: "PAYMENT",
      title: `Booking Confirmed · ${payment.booking.bookingCode}`,
      body: `Payment captured (${invoiceNumber}). Your GST invoice is ready to download.`,
      link: "/dashboard/business?tab=bookings",
    });

    await sendEmail({
      to: payment.booking.businessUser.email,
      subject: `Booking Confirmed & Invoice ${invoiceNumber}`,
      html: `<p>Your booking <strong>${payment.booking.bookingCode}</strong> for <strong>${payment.booking.listing.title}</strong> is confirmed. Invoice: ${invoiceNumber}.</p>`,
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "PAYMENT_CAPTURED",
      entity: "PAYMENT",
      entityId: payment.id,
      metadata: { invoiceNumber, amount: payment.amount },
    });

    return NextResponse.json({
      ok: true,
      invoiceNumber,
      bookingStatus: "CONFIRMED",
      paymentId: capturedPaymentId,
    });
  } catch (err) {
    console.error("Payment verify error:", err);
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}
