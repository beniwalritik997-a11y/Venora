import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { sendEmail } from "@/lib/mailer";
import { logAudit } from "@/lib/audit";

const signupSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  role: z.enum(["BUSINESS", "OWNER"]).default("BUSINESS"),
  phone: z.string().optional(),
  companyName: z.string().optional(),
  city: z.string().default("Gurugram"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`signup:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many signup attempts. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const fullName = sanitizeText(parsed.data.fullName);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: parsed.data.role,
        phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : null,
        emailVerified: false,
        profile: {
          create: {
            fullName,
            city: sanitizeText(parsed.data.city),
          },
        },
        ...(parsed.data.role === "BUSINESS" && parsed.data.companyName
          ? {
              company: {
                create: {
                  name: sanitizeText(parsed.data.companyName),
                },
              },
            }
          : {}),
      },
      include: { profile: true, company: true },
    });

    const verifyToken = crypto.randomBytes(24).toString("hex");
    await prisma.authToken.create({
      data: {
        userId: user.id,
        type: "EMAIL_VERIFY",
        token: verifyToken,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${verifyToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your Venora account",
      html: `<p>Welcome to Venora, ${fullName}!</p><p>Click <a href="${verifyUrl}">Verify Email</a> to confirm your email address.</p>`,
      text: `Verify your Venora email: ${verifyUrl}`,
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role as "BUSINESS" | "OWNER" | "ADMIN",
      fullName,
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "USER_SIGNUP",
      entity: "USER",
      entityId: user.id,
      metadata: { role: user.role },
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          profile: user.profile,
          company: user.company,
        },
        devVerifyUrl: process.env.NODE_ENV !== "production" ? verifyUrl : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Failed to create account." }, { status: 500 });
  }
}
