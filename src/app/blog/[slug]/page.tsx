import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SafeImage } from "@/components/ui/SafeImage";
import { ChevronLeft, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post) notFound();

  const paragraphs = post.content.split("\n\n").filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-8 py-10 space-y-6">
      <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[#F28A1E]">
        <ChevronLeft className="h-4 w-4" /> Back to Resources
      </Link>

      <div className="glass-card-strong overflow-hidden">
        <div className="aspect-[16/7] w-full overflow-hidden">
          <SafeImage src={post.coverImage} alt={post.title} className="h-full w-full object-cover" />
        </div>
        <div className="p-6 sm:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full bg-[#F28A1E] text-white px-3 py-1 font-bold">{post.category}</span>
            <span className="font-semibold">{post.authorName}</span>
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5" /> {post.readTimeMin} min read
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">{post.title}</h1>
          <p className="text-base text-[var(--text-secondary)] font-medium">{post.excerpt}</p>

          <div className="pt-4 border-t border-[var(--glass-border)] space-y-4 text-sm sm:text-base leading-relaxed">
            {paragraphs.map((block, i) =>
              block.startsWith("### ") ? (
                <h2 key={i} className="text-xl font-extrabold pt-2">
                  {block.replace("### ", "")}
                </h2>
              ) : (
                <p key={i} className="text-[var(--text-secondary)] whitespace-pre-line">
                  {block}
                </p>
              )
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
