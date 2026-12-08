import { prisma } from "@/lib/prisma";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredRaw, faqs] = await Promise.all([
    prisma.listing.findMany({
      where: { status: "ACTIVE", isVerified: true },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 2 },
        amenities: true,
      },
      orderBy: [{ visibilityTier: "desc" }, { avgRating: "desc" }],
      take: 6,
    }),
    prisma.faq.findMany({
      where: { published: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const featuredListings = featuredRaw.map((l) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    tagline: l.tagline,
    spaceType: l.spaceType,
    city: l.city,
    area: l.area,
    areaSqFt: l.areaSqFt,
    capacity: l.capacity,
    monthlyPrice: l.monthlyPrice,
    dailyPrice: l.dailyPrice,
    hourlyPrice: l.hourlyPrice,
    isVerified: l.isVerified,
    visibilityTier: l.visibilityTier,
    avgRating: l.avgRating,
    reviewCount: l.reviewCount,
    isDemo: l.isDemo,
    images: l.images,
    amenities: l.amenities.map((a) => a.name),
  }));

  return <HomeClient featuredListings={featuredListings} faqs={faqs} />;
}
