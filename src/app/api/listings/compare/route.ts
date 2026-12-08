import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const ids = (url.searchParams.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (ids.length === 0) {
    return NextResponse.json({ listings: [] });
  }

  const listings = await prisma.listing.findMany({
    where: { OR: [{ id: { in: ids } }, { slug: { in: ids } }] },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      amenities: true,
    },
  });

  return NextResponse.json({
    listings: listings.map((l) => ({
      ...l,
      amenities: l.amenities.map((a) => a.name),
    })),
  });
}
