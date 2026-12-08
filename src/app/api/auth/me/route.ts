import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      phone: user.phone,
      phoneVerified: user.phoneVerified,
      profile: user.profile,
      company: user.company,
    },
  });
}

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  bio: z.string().max(500).optional(),
  city: z.string().max(50).optional(),
  phone: z.string().max(24).optional(),
  preferredLang: z.enum(["en", "hi"]).optional(),
  notifyEmail: z.boolean().optional(),
  notifyInApp: z.boolean().optional(),
  bankAccountName: z.string().max(100).optional(),
  bankAccountNo: z.string().max(40).optional(),
  bankIfsc: z.string().max(20).optional(),
  upiId: z.string().max(80).optional(),
  company: z
    .object({
      name: z.string().min(2).max(120),
      gstNumber: z.string().max(20).optional().nullable(),
      industry: z.string().max(80).optional().nullable(),
      teamSize: z.number().int().positive().max(10000).optional().nullable(),
      address: z.string().max(250).optional().nullable(),
    })
    .optional(),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid profile payload" }, { status: 400 });
    }
    const data = parsed.data;

    if (data.phone !== undefined) {
      await prisma.user.update({
        where: { id: user.id },
        data: { phone: sanitizeText(data.phone) },
      });
    }

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        ...(data.fullName ? { fullName: sanitizeText(data.fullName) } : {}),
        ...(data.bio !== undefined ? { bio: sanitizeText(data.bio) } : {}),
        ...(data.city ? { city: sanitizeText(data.city) } : {}),
        ...(data.preferredLang ? { preferredLang: data.preferredLang } : {}),
        ...(data.notifyEmail !== undefined ? { notifyEmail: data.notifyEmail } : {}),
        ...(data.notifyInApp !== undefined ? { notifyInApp: data.notifyInApp } : {}),
        ...(data.bankAccountName !== undefined ? { bankAccountName: sanitizeText(data.bankAccountName) } : {}),
        ...(data.bankAccountNo !== undefined ? { bankAccountNo: sanitizeText(data.bankAccountNo) } : {}),
        ...(data.bankIfsc !== undefined ? { bankIfsc: sanitizeText(data.bankIfsc) } : {}),
        ...(data.upiId !== undefined ? { upiId: sanitizeText(data.upiId) } : {}),
      },
      create: {
        userId: user.id,
        fullName: data.fullName ? sanitizeText(data.fullName) : user.email,
        city: data.city ? sanitizeText(data.city) : "Delhi NCR",
      },
    });

    if (data.company) {
      await prisma.company.upsert({
        where: { userId: user.id },
        update: {
          name: sanitizeText(data.company.name),
          gstNumber: data.company.gstNumber ? sanitizeText(data.company.gstNumber) : null,
          industry: data.company.industry ? sanitizeText(data.company.industry) : null,
          teamSize: data.company.teamSize ?? null,
          address: data.company.address ? sanitizeText(data.company.address) : null,
        },
        create: {
          userId: user.id,
          name: sanitizeText(data.company.name),
          gstNumber: data.company.gstNumber ? sanitizeText(data.company.gstNumber) : null,
          industry: data.company.industry ? sanitizeText(data.company.industry) : null,
          teamSize: data.company.teamSize ?? null,
          address: data.company.address ? sanitizeText(data.company.address) : null,
        },
      });
    }

    const updated = await prisma.user.findUnique({
      where: { id: user.id },
      include: { profile: true, company: true },
    });

    return NextResponse.json({
      user: {
        id: updated!.id,
        email: updated!.email,
        role: updated!.role,
        emailVerified: updated!.emailVerified,
        phone: updated!.phone,
        phoneVerified: updated!.phoneVerified,
        profile: updated!.profile,
        company: updated!.company,
      },
    });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
