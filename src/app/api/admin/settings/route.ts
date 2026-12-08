import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const rows = await prisma.setting.findMany();
  return NextResponse.json({
    settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
  });
}

const updateSchema = z.object({
  updates: z.record(z.string(), z.string()),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings map." }, { status: 400 });
  }

  for (const [key, value] of Object.entries(parsed.data.updates)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });
  }

  await logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "SETTINGS_UPDATED",
    entity: "SETTING",
    metadata: parsed.data.updates,
  });

  const rows = await prisma.setting.findMany();
  return NextResponse.json({
    settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
  });
}
