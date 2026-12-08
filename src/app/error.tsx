"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="glass-card-strong p-10 space-y-4">
        <h1 className="text-2xl font-extrabold">Something went wrong</h1>
        <p className="text-sm text-[var(--text-secondary)]">{error.message || "Unexpected application error."}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[#F28A1E] text-white px-5 py-2.5 text-sm font-bold"
          >
            Try Again
          </button>
          <Link href="/" className="rounded-xl glass-card px-5 py-2.5 text-sm font-bold">
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
