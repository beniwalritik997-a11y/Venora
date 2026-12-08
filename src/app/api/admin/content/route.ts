import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";
import { slugify } from "@/lib/utils";
import { UNSPLASH_POOL } from "@/lib/constants";

export async function GET() {
  const [blogs, faqs] = await Promise.all([
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return NextResponse.json({ blogs, faqs });
}

const createSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("BLOG"),
    title: z.string().min(4).max(160),
    excerpt: z.string().min(10).max(300),
    content: z.string().min(20).max(10000),
    category: z.string().min(2).max(60),
    authorName: z.string().default("Khushi · CMO"),
    coverImage: z.string().optional(),
  }),
  z.object({
    kind: z.literal("FAQ"),
    question: z.string().min(5).max(300),
    answer: z.string().min(10).max(2000),
    category: z.enum(["GENERAL", "BUSINESS", "OWNER", "PAYMENTS"]).default("GENERAL"),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid content payload." }, { status: 400 });
  }

  if (parsed.data.kind === "BLOG") {
    const slug = `${slugify(parsed.data.title)}-${Date.now().toString(36).slice(-4)}`;
    const blog = await prisma.blogPost.create({
      data: {
        slug,
        title: sanitizeText(parsed.data.title),
        excerpt: sanitizeText(parsed.data.excerpt),
        content: parsed.data.content.trim(),
        category: sanitizeText(parsed.data.category),
        authorName: sanitizeText(parsed.data.authorName),
        coverImage: parsed.data.coverImage || UNSPLASH_POOL.OFFICE[0],
      },
    });
    return NextResponse.json({ blog }, { status: 201 });
  }

  const faq = await prisma.faq.create({
    data: {
      question: sanitizeText(parsed.data.question),
      answer: sanitizeText(parsed.data.answer),
      category: parsed.data.category,
      sortOrder: 99,
    },
  });
  return NextResponse.json({ faq }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (!kind || !id) {
    return NextResponse.json({ error: "kind and id required" }, { status: 400 });
  }

  if (kind === "BLOG") {
    await prisma.blogPost.delete({ where: { id } });
  } else {
    await prisma.faq.delete({ where: { id } });
  }
  return NextResponse.json({ ok: true });
}
