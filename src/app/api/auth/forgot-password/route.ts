import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    let devResetUrl: string | undefined;
    if (user) {
      const token = crypto.randomBytes(24).toString("hex");
      await prisma.authToken.create({
        data: {
          userId: user.id,
          type: "PASSWORD_RESET",
          token,
          expiresAt: new Date(Date.now() + 1000 * 60 * 30),
        },
      });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${token}`;
      devResetUrl = process.env.NODE_ENV !== "production" ? resetUrl : undefined;

      await sendEmail({
        to: email,
        subject: "Reset your Venora password",
        html: `<p>Use the link below to reset your password (expires in 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
        text: `Reset your Venora password: ${resetUrl}`,
      });
    }

    return NextResponse.json({
      message: "If an account exists for that email, a password reset link has been sent.",
      devResetUrl,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process request." }, { status: 500 });
  }
}
