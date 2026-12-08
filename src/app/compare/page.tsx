"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { GitCompareArrows, ShieldCheck, Star, Trash2 } from "lucide-react";
import { useCompare } from "@/components/providers";
import { SafeImage } from "@/components/ui/SafeImage";
import { SPACE_TYPE_LABELS } from "@/lib/constants";
import { formatINR } from "@/lib/utils";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useCompare();

  const { data, isLoading } = useQuery({
    queryKey: ["compare-listings", compareIds.join(",")],
    queryFn: async () => {
      if (compareIds.length === 0) return { listings: [] };
      const res = await fetch(`/api/listings/compare?ids=${encodeURIComponent(compareIds.join(","))}`);
      return res.json();
    },
  });

  const listings = data?.listings || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-8 space-y-6">
      <div className="glass-card-strong p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
            <GitCompareArrows className="h-6 w-6 text-[#F28A1E]" />
            Compare Commercial Spaces
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Side-by-side comparison of up to 3 spaces ({listings.length}/3 selected).
          </p>
        </div>
        <div className="flex gap-2">
          {listings.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="rounded-xl border border-[var(--glass-border)] px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          )}
          <Link href="/explore" className="rounded-xl bg-[#F28A1E] text-white px-4 py-2 text-xs font-bold">
            Add Spaces
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="glass-card h-72 animate-pulse" />
      ) : listings.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-3">
          <p className="font-bold text-lg">Your comparison tray is empty</p>
          <p className="text-sm text-[var(--text-secondary)]">
            Click the compare icon on any listing card in Explore to compare prices, sizes, and amenities side by side.
          </p>
          <Link href="/explore" className="inline-block rounded-xl bg-[#123D2F] text-white px-5 py-2.5 text-sm font-semibold">
            Explore Spaces
          </Link>
        </div>
      ) : (
        <div className="glass-card overflow-x-auto p-4 sm:p-6">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-[var(--glass-border)]">
                <th className="py-3 pr-4 w-44 text-xs uppercase tracking-wider text-[var(--text-secondary)]">Metric</th>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {listings.map((l: any) => (
                  <th key={l.id} className="py-3 px-3 align-top">
                    <div className="space-y-2">
                      <div className="aspect-[16/10] rounded-xl overflow-hidden">
                        <SafeImage src={l.images?.[0]?.url} spaceType={l.spaceType} alt={l.title} className="h-full w-full object-cover" />
                      </div>
                      <Link href={`/listings/${l.slug}`} className="font-bold text-base hover:text-[#F28A1E] block">
                        {l.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(l.slug)}
                        className="text-xs text-rose-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {[
                { label: "Location", render: (l: { area: string; city: string }) => `${l.area}, ${l.city}` },
                { label: "Category", render: (l: { spaceType: string }) => SPACE_TYPE_LABELS[l.spaceType] || l.spaceType },
                { label: "Monthly Rate", render: (l: { monthlyPrice: number }) => formatINR(l.monthlyPrice) },
                { label: "Daily Rate", render: (l: { dailyPrice?: number }) => (l.dailyPrice ? formatINR(l.dailyPrice) : "—") },
                { label: "Floor Area", render: (l: { areaSqFt: number }) => `${l.areaSqFt.toLocaleString("en-IN")} sq ft` },
                { label: "Team Capacity", render: (l: { capacity: number }) => `${l.capacity} seats` },
                {
                  label: "Verified",
                  render: (l: { isVerified: boolean }) =>
                    l.isVerified ? (
                      <span className="inline-flex items-center gap-1 text-[#1F6B4F] font-semibold">
                        <ShieldCheck className="h-4 w-4 text-[#F28A1E]" /> Verified
                      </span>
                    ) : (
                      "Pending"
                    ),
                },
                {
                  label: "Rating",
                  render: (l: { avgRating: number; reviewCount: number }) => (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="h-4 w-4 fill-[#F28A1E] text-[#F28A1E]" /> {l.avgRating || "New"} ({l.reviewCount})
                    </span>
                  ),
                },
                {
                  label: "Amenities",
                  render: (l: { amenities: string[] }) => (
                    <div className="flex flex-wrap gap-1">
                      {l.amenities.map((a) => (
                        <span key={a} className="rounded-full bg-white/60 dark:bg-white/10 px-2 py-0.5 text-[11px]">
                          {a}
                        </span>
                      ))}
                    </div>
                  ),
                },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="py-3 pr-4 font-semibold text-xs text-[var(--text-secondary)]">{row.label}</td>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {listings.map((l: any) => (
                    <td key={l.id} className="py-3 px-3 text-sm">
                      {row.render(l)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
