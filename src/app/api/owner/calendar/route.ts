import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

export async function GET(req: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const listingId = url.searchParams.get("listingId");

  const blocks = await prisma.availabilityBlock.findMany({
    where: {
      listing: auth.user.role === "ADMIN" ? {} : { ownerId: auth.user.id },
      ...(listingId ? { listingId } : {}),
    },
    include: { listing: { select: { id: true, title: true } } },
    orderBy: { startDate: "asc" },
  });

  return NextResponse.json({ blocks });
}

const createBlockSchema = z.object({
  listingId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().max(100).default("OWNER_BLOCKED"),
});

export async function POST(req: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = createBlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid block dates." }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({ where: { id: parsed.data.listingId } });
    if (!listing || (listing.ownerId !== auth.user.id && auth.user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Listing not found or forbidden." }, { status: 403 });
    }

    const startDate = new Date(parsed.data.startDate);
    const endDate = new Date(parsed.data.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return NextResponse.json({ error: "End date must be after start date." }, { status: 400 });
    }

    const block = await prisma.availabilityBlock.create({
      data: {
        listingId: listing.id,
        startDate,
        endDate,
        reason: sanitizeText(parsed.data.reason),
      },
    });

    return NextResponse.json({ block }, { status: 201 });
  } catch (err) {
    console.error("POST /api/owner/calendar error:", err);
    return NextResponse.json({ error: "Failed to block dates." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireRole(["OWNER", "ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const blockId = url.searchParams.get("blockId");
  if (!blockId) {
    return NextResponse.json({ error: "blockId required." }, { status: 400 });
  }

  const block = await prisma.availabilityBlock.findUnique({
    where: { id: blockId },
    include: { listing: true },
  });
  if (!block || (block.listing.ownerId !== auth.user.id && auth.user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Block not found or forbidden." }, { status: 403 });
  }
  if (block.reason === "BOOKED") {
    return NextResponse.json({ error: "Cannot unblock a confirmed booking slot directly." }, { status: 400 });
  }

  await prisma.availabilityBlock.delete({ where: { id: blockId } });
  return NextResponse.json({ ok: true });
}
