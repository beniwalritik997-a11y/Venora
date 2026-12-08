import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { sendEmail } from "@/lib/mailer";
import { createNotification, logAudit } from "@/lib/audit";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tickets = await prisma.ticket.findMany({
    where: user.role === "ADMIN" ? {} : { OR: [{ userId: user.id }, { email: user.email }] },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ tickets });
}

const createTicketSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  category: z.enum(["GENERAL", "BOOKING_ISSUE", "LISTING_HELP", "BILLING", "TRUST_SAFETY"]).default("GENERAL"),
  subject: z.string().min(4).max(180),
  message: z.string().min(5).max(2000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
});

export async function POST(req: Request) {
  const user = await getSessionUser();

  try {
    const body = await req.json();
    const parsed = createTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid ticket fields." }, { status: 400 });
    }

    const d = parsed.data;
    const ticketCode = `TKT-${Date.now().toString().slice(-6)}`;

    const ticket = await prisma.ticket.create({
      data: {
        ticketCode,
        userId: user?.id ?? null,
        email: d.email.toLowerCase().trim(),
        name: sanitizeText(d.name),
        category: d.category,
        subject: sanitizeText(d.subject),
        priority: d.priority,
        messages: {
          create: {
            senderId: user?.id ?? null,
            senderName: sanitizeText(d.name),
            body: sanitizeText(d.message),
          },
        },
      },
      include: { messages: true },
    });

    await sendEmail({
      to: d.email,
      subject: `[${ticketCode}] We received your Venora support request`,
      html: `<p>Hi ${sanitizeText(d.name)},</p><p>Your ticket <strong>${ticketCode}</strong> regarding "${sanitizeText(d.subject)}" has been logged. Our COO team will respond shortly.</p>`,
    });

    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: "SYSTEM",
        title: `New Support Ticket ${ticketCode}`,
        body: `${sanitizeText(d.subject)} (${d.category})`,
        link: "/dashboard/admin?tab=tickets",
      });
    }

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/tickets error:", err);
    return NextResponse.json({ error: "Failed to submit ticket." }, { status: 500 });
  }
}

const patchTicketSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  replyBody: z.string().min(2).max(2000).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = patchTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update." }, { status: 400 });
  }

  const existing = await prisma.ticket.findUnique({ where: { id: parsed.data.ticketId } });
  if (!existing) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  if (parsed.data.replyBody) {
    await prisma.ticketMessage.create({
      data: {
        ticketId: existing.id,
        senderId: auth.user.id,
        senderName: auth.user.profile?.fullName || "Venora Support",
        body: sanitizeText(parsed.data.replyBody),
      },
    });
  }

  const updated = await prisma.ticket.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      assignedTo: auth.user.id,
      ...(existing.firstResponseAt ? {} : { firstResponseAt: new Date() }),
    },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (existing.userId) {
    await createNotification({
      userId: existing.userId,
      type: "SYSTEM",
      title: `Support Ticket ${existing.ticketCode} Updated`,
      body: parsed.data.replyBody ? sanitizeText(parsed.data.replyBody).slice(0, 120) : `Status: ${updated.status}`,
      link: "/contact",
    });
  }

  await logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "TICKET_UPDATED",
    entity: "TICKET",
    entityId: existing.id,
    metadata: { status: updated.status },
  });

  return NextResponse.json({ ticket: updated });
}
