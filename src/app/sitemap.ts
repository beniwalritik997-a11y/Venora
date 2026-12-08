import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const staticRoutes = [
    "",
    "/explore",
    "/compare",
    "/how-it-works",
    "/for-owners",
    "/pricing",
    "/about",
    "/roadmap",
    "/contact",
    "/blog",
    "/legal/terms",
    "/legal/privacy",
    "/legal/refund",
    "/legal/guidelines",
  ];

  let listingEntries: MetadataRoute.Sitemap = [];
  let blogEntries: MetadataRoute.Sitemap = [];
  try {
    const [listings, blogs] = await Promise.all([
      prisma.listing.findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true } }),
      prisma.blogPost.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    ]);
    listingEntries = listings.map((l) => ({
      url: `${baseUrl}/listings/${l.slug}`,
      lastModified: l.updatedAt,
    }));
    blogEntries = blogs.map((b) => ({
      url: `${baseUrl}/blog/${b.slug}`,
      lastModified: b.updatedAt,
    }));
  } catch {
    // ignore if db unavailable during build
  }

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
    })),
    ...listingEntries,
    ...blogEntries,
  ];
}
