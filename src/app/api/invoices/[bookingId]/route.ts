import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateInvoicePdfBuffer } from "@/lib/invoice";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bookingId } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      listing: true,
      businessUser: { include: { profile: true, company: true } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const isAllowed =
    booking.businessUserId === user.id ||
    booking.listing.ownerId === user.id ||
    user.role === "ADMIN";
  if (!isAllowed) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const payment = booking.payments[0];
  const invoiceNumber = payment?.invoiceNumber || `PROFORMA-${booking.bookingCode}`;

  const pdfBuffer = generateInvoicePdfBuffer({
    invoiceNumber,
    bookingCode: booking.bookingCode,
    issuedDate: (payment?.createdAt || booking.createdAt).toISOString().slice(0, 10),
    listingTitle: booking.listing.title,
    listingAddress: `${booking.listing.address}, ${booking.listing.city}`,
    customerName: booking.businessUser.profile?.fullName || booking.businessUser.email,
    customerEmail: booking.businessUser.email,
    companyName: booking.businessUser.company?.name,
    gstNumber: booking.businessUser.company?.gstNumber,
    durationLabel: `${booking.durationUnits} ${booking.durationType}`,
    startDate: booking.startDate.toISOString().slice(0, 10),
    endDate: booking.endDate.toISOString().slice(0, 10),
    baseAmount: booking.baseAmount,
    discountAmount: booking.discountAmount,
    serviceFee: booking.serviceFee,
    gstAmount: booking.gstAmount,
    depositAmount: booking.depositAmount,
    totalAmount: booking.totalAmount,
    paymentStatus: payment?.status || booking.status,
    paymentProvider: payment?.provider || "VENORA",
  });

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoiceNumber}.pdf"`,
    },
  });
}
