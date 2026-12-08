import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SafeImage } from "@/components/ui/SafeImage";
import { Clock, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog & Resources",
  description: "Guides for startups, D2C brands, and commercial property owners across Delhi NCR.",
};

export default async function BlogListPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-8">
      <div className="glass-card-strong p-8 space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">
          CMO Playbooks &amp; Guides
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold">Venora Resources</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Insights on flexible commercial real estate, D2C pop-up experiments, and monetizing idle NCR spaces.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="glass-card overflow-hidden flex flex-col group hover:-translate-y-1 transition-all"
          >
            <div className="aspect-[16/10] overflow-hidden">
              <SafeImage
                src={post.coverImage}
                alt={post.title}
                className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#F28A1E]">{post.category}</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3" /> {post.readTimeMin} min read
                  </span>
                </div>
                <h2 className="font-extrabold text-lg leading-snug">{post.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-3">{post.excerpt}</p>
              </div>
              <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between text-xs font-bold">
                <span>{post.authorName}</span>
                <span className="inline-flex items-center gap-1 text-[#F28A1E]">
                  Read <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
