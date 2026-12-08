import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ token: z.string().min(10) });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification token." }, { status: 400 });
    }

    const record = await prisma.authToken.findUnique({ where: { token: parsed.data.token } });
    if (!record || record.used || record.type !== "EMAIL_VERIFY" || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Verification link is invalid or expired." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
      prisma.authToken.update({ where: { id: record.id }, data: { used: true } }),
    ]);

    return NextResponse.json({ message: "Email verified successfully!" });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Failed to verify email." }, { status: 500 });
  }
}
