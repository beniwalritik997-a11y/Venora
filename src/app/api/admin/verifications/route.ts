import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { createNotification, logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const requests = await prisma.verificationRequest.findMany({
    include: {
      listing: {
        include: { images: { orderBy: { sortOrder: "asc" }, take: 2 } },
      },
      owner: { include: { profile: true } },
      documents: true,
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ requests });
}

const reviewSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REJECTED"]),
  checklist: z.record(z.string(), z.boolean()),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification decision." }, { status: 400 });
    }

    const existing = await prisma.verificationRequest.findUnique({
      where: { id: parsed.data.requestId },
      include: { listing: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Verification request not found." }, { status: 404 });
    }

    const isApproved = parsed.data.decision === "APPROVED";
    const notes = parsed.data.notes ? sanitizeText(parsed.data.notes) : undefined;

    await prisma.$transaction([
      prisma.verificationRequest.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.decision,
          checklistJson: JSON.stringify(parsed.data.checklist),
          reviewerId: auth.user.id,
          reviewerNotes: notes,
          reviewedAt: new Date(),
        },
      }),
      prisma.listing.update({
        where: { id: existing.listingId },
        data: {
          isVerified: isApproved,
          status: isApproved
            ? "ACTIVE"
            : parsed.data.decision === "REJECTED"
            ? "REJECTED"
            : "PENDING_REVIEW",
          verificationNotes: notes,
        },
      }),
      prisma.profile.updateMany({
        where: { userId: existing.ownerId },
        data: { kycStatus: isApproved ? "VERIFIED" : "PENDING" },
      }),
    ]);

    await createNotification({
      userId: existing.ownerId,
      type: "VERIFICATION",
      title: `Verification ${parsed.data.decision}: ${existing.listing.title}`,
      body:
        notes ||
        (isApproved
          ? "Your listing passed Venora's 5-point check and is now live with a Verified badge."
          : "Please review feedback and resubmit documentation."),
      link: "/dashboard/owner?tab=verification",
    });

    await logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: `VERIFICATION_${parsed.data.decision}`,
      entity: "VERIFICATION_REQUEST",
      entityId: existing.id,
      metadata: { listingId: existing.listingId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/verifications error:", err);
    return NextResponse.json({ error: "Failed to process verification." }, { status: 500 });
  }
}
