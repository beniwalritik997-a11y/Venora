import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="glass-card-strong p-10 space-y-4">
        <Compass className="h-12 w-12 text-[#F28A1E] mx-auto" />
        <h1 className="text-4xl font-extrabold">404 — Space Not Found</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          This commercial listing or page may have moved or been archived.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/" className="rounded-xl bg-[#123D2F] text-white px-5 py-2.5 text-sm font-bold">
            Home
          </Link>
          <Link href="/explore" className="rounded-xl bg-[#F28A1E] text-white px-5 py-2.5 text-sm font-bold">
            Explore Delhi NCR
          </Link>
        </div>
      </div>
    </div>
  );
}
