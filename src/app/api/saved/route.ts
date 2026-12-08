import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [savedListings, savedSearches] = await Promise.all([
    prisma.savedListing.findMany({
      where: { userId: user.id },
      include: {
        listing: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            amenities: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.savedSearch.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    savedListings: savedListings.map((s) => ({
      id: s.id,
      listingId: s.listingId,
      listing: {
        ...s.listing,
        amenities: s.listing.amenities.map((a) => a.name),
      },
    })),
    savedSearches,
  });
}

const toggleSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("LISTING"), listingId: z.string().min(1) }),
  z.object({
    kind: z.literal("SEARCH"),
    name: z.string().min(2).max(100),
    queryParams: z.record(z.string(), z.unknown()),
  }),
]);

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save spaces or searches." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid save request." }, { status: 400 });
    }

    if (parsed.data.kind === "LISTING") {
      const existing = await prisma.savedListing.findUnique({
        where: {
          userId_listingId: {
            userId: user.id,
            listingId: parsed.data.listingId,
          },
        },
      });
      if (existing) {
        await prisma.savedListing.delete({ where: { id: existing.id } });
        return NextResponse.json({ saved: false });
      }
      await prisma.savedListing.create({
        data: { userId: user.id, listingId: parsed.data.listingId },
      });
      return NextResponse.json({ saved: true });
    }

    const search = await prisma.savedSearch.create({
      data: {
        userId: user.id,
        name: sanitizeText(parsed.data.name),
        queryParams: JSON.stringify(parsed.data.queryParams),
      },
    });
    return NextResponse.json({ savedSearch: search }, { status: 201 });
  } catch (err) {
    console.error("POST /api/saved error:", err);
    return NextResponse.json({ error: "Failed to save item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const searchId = url.searchParams.get("searchId");
  if (!searchId) {
    return NextResponse.json({ error: "searchId required." }, { status: 400 });
  }
  await prisma.savedSearch.deleteMany({
    where: { id: searchId, userId: user.id },
  });
  return NextResponse.json({ ok: true });
}
