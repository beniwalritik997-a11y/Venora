import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    await sendEmail({
      to: email,
      subject: "Subscribed to Venora Delhi NCR Updates",
      html: "<p>Thanks for subscribing! You'll receive updates on newly verified flexible commercial spaces across Delhi NCR.</p>",
    });

    return NextResponse.json({ message: "Subscribed to Venora NCR pilot updates!" });
  } catch (err) {
    console.error("Newsletter error:", err);
    return NextResponse.json({ error: "Subscription failed." }, { status: 500 });
  }
}
