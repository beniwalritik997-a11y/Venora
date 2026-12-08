import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  action: z.enum(["SEND", "VERIFY"]),
  phone: z.string().min(8).max(20).optional(),
  otp: z.string().length(6).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first to verify your phone." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid OTP request." }, { status: 400 });
    }

    if (parsed.data.action === "SEND") {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const tokenKey = `OTP-${user.id}-${code}`;
      await prisma.authToken.create({
        data: {
          userId: user.id,
          type: "PHONE_OTP",
          token: tokenKey,
          expiresAt: new Date(Date.now() + 1000 * 60 * 10),
        },
      });
      if (parsed.data.phone) {
        await prisma.user.update({ where: { id: user.id }, data: { phone: parsed.data.phone } });
      }
      console.log(`[VENORA DEV OTP] User ${user.email} OTP: ${code}`);
      return NextResponse.json({
        message: "OTP dispatched (mock dev mode).",
        devOtp: process.env.NODE_ENV !== "production" ? code : undefined,
      });
    }

    const tokenKey = `OTP-${user.id}-${parsed.data.otp}`;
    const record = await prisma.authToken.findUnique({ where: { token: tokenKey } });
    if (!record || record.used || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Invalid or expired OTP code." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { phoneVerified: true } }),
      prisma.authToken.update({ where: { id: record.id }, data: { used: true } }),
    ]);

    return NextResponse.json({ message: "Phone number verified!" });
  } catch (err) {
    console.error("OTP error:", err);
    return NextResponse.json({ error: "OTP operation failed." }, { status: 500 });
  }
}
