import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { createNotification, logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const reports = await prisma.report.findMany({
    include: {
      listing: { select: { id: true, title: true, slug: true, city: true, status: true } },
      reporter: { select: { email: true, profile: { select: { fullName: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reports });
}

const createReportSchema = z.object({
  listingId: z.string().min(1),
  reason: z.string().min(3).max(160),
  details: z.string().min(5).max(1500),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  try {
    const body = await req.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Reason and details are required." }, { status: 400 });
    }

    const report = await prisma.report.create({
      data: {
        listingId: parsed.data.listingId,
        reporterId: user?.id ?? null,
        reason: sanitizeText(parsed.data.reason),
        details: sanitizeText(parsed.data.details),
      },
    });

    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: "SYSTEM",
        title: "Listing Reported",
        body: sanitizeText(parsed.data.reason),
        link: "/dashboard/admin?tab=reports",
      });
    }

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/reports error:", err);
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}

const patchReportSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["OPEN", "REVIEWED", "DISMISSED", "ACTION_TAKEN"]),
  resolution: z.string().max(500).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = patchReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const updated = await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: {
      status: parsed.data.status,
      resolution: parsed.data.resolution ? sanitizeText(parsed.data.resolution) : null,
    },
  });

  await logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "REPORT_UPDATED",
    entity: "REPORT",
    entityId: updated.id,
    metadata: { status: updated.status },
  });

  return NextResponse.json({ report: updated });
}
