import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { createNotification } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const enquiryId = url.searchParams.get("enquiryId");
  if (!enquiryId) {
    return NextResponse.json({ error: "enquiryId required" }, { status: 400 });
  }

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { listing: true },
  });
  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }
  if (
    enquiry.businessUserId !== user.id &&
    enquiry.listing.ownerId !== user.id &&
    user.role !== "ADMIN"
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  // Mark incoming messages as read
  await prisma.message.updateMany({
    where: { enquiryId, senderId: { not: user.id }, isRead: false },
    data: { isRead: true },
  });

  const messages = await prisma.message.findMany({
    where: { enquiryId },
    include: { sender: { include: { profile: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ messages });
}

const sendSchema = z.object({
  enquiryId: z.string().min(1),
  body: z.string().min(1).max(2000),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await req.json();
    const parsed = sendSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message body is required." }, { status: 400 });
    }

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: parsed.data.enquiryId },
      include: { listing: true },
    });
    if (!enquiry) {
      return NextResponse.json({ error: "Thread not found." }, { status: 404 });
    }

    const isOwner = enquiry.listing.ownerId === user.id;
    const isSeeker = enquiry.businessUserId === user.id;
    if (!isOwner && !isSeeker && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const msg = await prisma.message.create({
      data: {
        enquiryId: enquiry.id,
        senderId: user.id,
        body: sanitizeText(parsed.data.body),
      },
      include: { sender: { include: { profile: true } } },
    });

    await prisma.enquiry.update({
      where: { id: enquiry.id },
      data: { updatedAt: new Date() },
    });

    const recipientId = isOwner ? enquiry.businessUserId : enquiry.listing.ownerId;
    await createNotification({
      userId: recipientId,
      type: "MESSAGE",
      title: `New message · ${enquiry.listing.title}`,
      body: sanitizeText(parsed.data.body).slice(0, 120),
      link: isOwner ? `/dashboard/business?tab=messages&enquiry=${enquiry.id}` : `/dashboard/owner?tab=messages&enquiry=${enquiry.id}`,
    });

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    console.error("POST /api/messages error:", err);
    return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
  }
}
