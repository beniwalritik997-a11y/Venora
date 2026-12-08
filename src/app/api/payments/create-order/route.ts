import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  bookingId: z.string().min(1),
  useMock: z.boolean().default(true),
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
      return NextResponse.json({ error: "bookingId is required." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { listing: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (booking.businessUserId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (!["APPROVED", "COUNTERED"].includes(booking.status)) {
      return NextResponse.json(
        { error: `Booking must be APPROVED or COUNTERED before payment (currently ${booking.status}).` },
        { status: 400 }
      );
    }

    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    let provider: "RAZORPAY" | "MOCK" = "MOCK";
    let orderId = `order_mock_${Date.now()}`;

    if (!parsed.data.useMock && razorpayKeyId && razorpaySecret) {
      const authHeader = Buffer.from(`${razorpayKeyId}:${razorpaySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: booking.totalAmount * 100, // paise
          currency: "INR",
          receipt: booking.bookingCode,
        }),
      });
      if (rzpRes.ok) {
        const rzpData = await rzpRes.json();
        orderId = rzpData.id;
        provider = "RAZORPAY";
      }
    }

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        userId: user.id,
        provider,
        orderId,
        amount: booking.totalAmount,
        currency: "INR",
        status: "CREATED",
      },
    });

    return NextResponse.json({
      payment,
      orderId,
      amount: booking.totalAmount,
      currency: "INR",
      provider,
      razorpayKeyId: provider === "RAZORPAY" ? razorpayKeyId : null,
      listingTitle: booking.listing.title,
      bookingCode: booking.bookingCode,
    });
  } catch (err) {
    console.error("Create payment order error:", err);
    return NextResponse.json({ error: "Failed to create payment order." }, { status: 500 });
  }
}
