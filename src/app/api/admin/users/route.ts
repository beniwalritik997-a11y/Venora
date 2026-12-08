import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      emailVerified: true,
      phone: true,
      createdAt: true,
      profile: true,
      company: true,
      _count: { select: { listings: true, bookings: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

const patchSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (parsed.data.userId === auth.user.id) {
    return NextResponse.json({ error: "You cannot suspend your own admin account." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { status: parsed.data.status },
  });

  await logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: `USER_${parsed.data.status}`,
    entity: "USER",
    entityId: updated.id,
  });

  return NextResponse.json({ user: updated });
}
