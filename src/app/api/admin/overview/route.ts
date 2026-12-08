import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [
    verifiedListings,
    totalListings,
    totalEnquiries,
    totalBookings,
    completedBookings,
    bookingsWithUsers,
    paymentsCaptured,
    payouts,
    settingsRows,
    listingsByCity,
    listingsByType,
  ] = await Promise.all([
    prisma.listing.count({ where: { isVerified: true } }),
    prisma.listing.count(),
    prisma.enquiry.count(),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: "COMPLETED" } }),
    prisma.booking.groupBy({ by: ["businessUserId"], _count: { id: true } }),
    prisma.payment.findMany({ where: { status: "CAPTURED" }, select: { amount: true } }),
    prisma.payout.findMany({ select: { platformFee: true } }),
    prisma.setting.findMany(),
    prisma.listing.groupBy({ by: ["city"], _count: { id: true } }),
    prisma.listing.groupBy({ by: ["spaceType"], _count: { id: true } }),
  ]);

  const settings = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));
  const gmv = paymentsCaptured.reduce((sum, p) => sum + p.amount, 0);
  const feesEarned = payouts.reduce((sum, p) => sum + p.platformFee, 0);
  const repeatUsers = bookingsWithUsers.filter((b) => b._count.id > 1).length;
  const repeatUsePct =
    bookingsWithUsers.length > 0 ? Math.round((repeatUsers / bookingsWithUsers.length) * 100) : 0;

  const monthlyBurn = Number(settings.monthly_burn_inr || 185000);
  const cashReserve = Number(settings.cash_reserve_inr || 2400000);
  const runwayMonths = monthlyBurn > 0 ? Math.round((cashReserve / monthlyBurn) * 10) / 10 : 0;
  const estimatedCac = Number(settings.estimated_cac_inr || 1250);

  return NextResponse.json({
    kpis: {
      verifiedListings,
      totalListings,
      qualifiedLeads: totalEnquiries,
      bookingRequests: totalBookings,
      completedBookings,
      repeatUsePct,
      acquisitionCostInr: estimatedCac,
      gmvInr: gmv,
      feesEarnedInr: feesEarned,
      cashReserveInr: cashReserve,
      monthlyBurnInr: monthlyBurn,
      runwayMonths,
    },
    charts: {
      byCity: listingsByCity.map((c) => ({ name: c.city, count: c._count.id })),
      byType: listingsByType.map((t) => ({ name: t.spaceType, count: t._count.id })),
    },
    settings,
  });
}
