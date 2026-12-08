import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { createNotification, trackEvent } from "@/lib/audit";
import { sendEmail } from "@/lib/mailer";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const enquiries = await prisma.enquiry.findMany({
    where:
      user.role === "ADMIN"
        ? {}
        : user.role === "OWNER"
        ? { OR: [{ listing: { ownerId: user.id } }, { businessUserId: user.id }] }
        : { businessUserId: user.id },
    include: {
      listing: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          owner: { include: { profile: true } },
        },
      },
      businessUser: { include: { profile: true } },
      messages: {
        include: { sender: { include: { profile: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ enquiries });
}

const createSchema = z.object({
  listingId: z.string().min(1),
  subject: z.string().min(3).max(160),
  message: z.string().min(3).max(2000),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to send an enquiry." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({
      where: { id: parsed.data.listingId },
      include: { owner: true },
    });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        listingId: listing.id,
        businessUserId: user.id,
        subject: sanitizeText(parsed.data.subject),
        messages: {
          create: {
            senderId: user.id,
            body: sanitizeText(parsed.data.message),
          },
        },
      },
      include: {
        messages: { include: { sender: { include: { profile: true } } } },
        listing: true,
      },
    });

    await createNotification({
      userId: listing.ownerId,
      type: "MESSAGE",
      title: `New Enquiry on ${listing.title}`,
      body: `${user.profile?.fullName || user.email}: ${sanitizeText(parsed.data.subject)}`,
      link: `/dashboard/owner?tab=messages&enquiry=${enquiry.id}`,
    });

    await sendEmail({
      to: listing.owner.email,
      subject: `New Venora Enquiry: ${listing.title}`,
      html: `<p><strong>${user.profile?.fullName || user.email}</strong> asked: ${sanitizeText(parsed.data.message)}</p>`,
    });

    await trackEvent({
      eventType: "ENQUIRY",
      userId: user.id,
      listingId: listing.id,
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("POST /api/enquiries error:", err);
    return NextResponse.json({ error: "Failed to send enquiry." }, { status: 500 });
  }
}
