"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, MapPin, Users, Maximize2, Star, Heart, GitCompareArrows } from "lucide-react";
import { SafeImage } from "./SafeImage";
import { SPACE_TYPE_LABELS } from "@/lib/constants";
import { formatINR } from "@/lib/utils";
import { useAuth, useCompare, useToast } from "@/components/providers";

export interface ListingCardData {
  id: string;
  slug: string;
  title: string;
  tagline?: string | null;
  spaceType: string;
  city: string;
  area: string;
  areaSqFt: number;
  capacity: number;
  monthlyPrice: number;
  dailyPrice?: number | null;
  hourlyPrice?: number | null;
  activePrice?: number;
  distanceKm?: number;
  isVerified: boolean;
  visibilityTier?: string;
  avgRating: number;
  reviewCount: number;
  isDemo?: boolean;
  images: Array<{ url: string; caption?: string | null }>;
  amenities?: string[];
}

export function ListingCard({
  listing,
  durationLabel = "/mo",
  initialSaved = false,
  onSelectPin,
}: {
  listing: ListingCardData;
  durationLabel?: string;
  initialSaved?: boolean;
  onSelectPin?: () => void;
}) {
  const { user } = useAuth();
  const { compareIds, toggleCompare } = useCompare();
  const { toast } = useToast();
  const [saved, setSaved] = useState(initialSaved);
  const isCompared = compareIds.includes(listing.slug);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast("Sign in to save spaces to your shortlist", "info");
      return;
    }
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "LISTING", listingId: listing.id }),
    });
    if (res.ok) {
      const data = await res.json();
      setSaved(data.saved);
      toast(data.saved ? "Saved to your shortlist" : "Removed from saved spaces", "success");
    }
  };

  const displayPrice = listing.activePrice ?? listing.monthlyPrice;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onMouseEnter={onSelectPin}
      className="glass-card overflow-hidden flex flex-col group transition-shadow hover:shadow-[0_24px_60px_-12px_rgba(31,107,79,0.28)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <Link href={`/listings/${listing.slug}`} className="block h-full w-full">
          <SafeImage
            src={listing.images?.[0]?.url}
            spaceType={listing.spaceType}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 pointer-events-none" />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#123D2F]/90 px-2.5 py-1 text-[11px] font-semibold text-[#FBF6EA] backdrop-blur-md border border-white/20">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F28A1E]" />
              Verified
            </span>
          )}
          {listing.visibilityTier === "SPOTLIGHT" && (
            <span className="rounded-full bg-[#F28A1E] px-2.5 py-1 text-[11px] font-semibold text-white">
              Spotlight
            </span>
          )}
          {listing.isDemo && (
            <span className="rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur-sm">
              Demo Sample
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 flex gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(listing.slug);
            }}
            aria-label={`Compare ${listing.title}`}
            className={`h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
              isCompared
                ? "bg-[#F28A1E] text-white border-[#F28A1E]"
                : "bg-black/45 text-white border-white/25 hover:bg-black/65"
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            aria-label={`Save ${listing.title}`}
            className={`h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
              saved
                ? "bg-rose-500 text-white border-rose-400"
                : "bg-black/45 text-white border-white/25 hover:bg-black/65"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md border border-white/20">
            {SPACE_TYPE_LABELS[listing.spaceType] || listing.spaceType}
          </span>
          {listing.avgRating > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-semibold backdrop-blur-sm">
              <Star className="h-3 w-3 fill-[#F28A1E] text-[#F28A1E]" />
              {listing.avgRating.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link href={`/listings/${listing.slug}`} className="hover:text-[#F28A1E] transition-colors">
            <h3 className="font-bold text-base leading-snug line-clamp-1">{listing.title}</h3>
          </Link>
          <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0" />
            <span className="truncate">
              {listing.area}, {listing.city}
              {typeof listing.distanceKm === "number" ? ` · ${listing.distanceKm} km` : ""}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {listing.capacity} seats
          </span>
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="h-3.5 w-3.5" />
            {listing.areaSqFt.toLocaleString("en-IN")} sq ft
          </span>
        </div>

        <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between">
          <div>
            <span className="text-lg font-extrabold text-[#123D2F] dark:text-[#FBF6EA]">
              {formatINR(displayPrice)}
            </span>
            <span className="text-xs text-[var(--text-secondary)]"> {durationLabel}</span>
          </div>
          <Link
            href={`/listings/${listing.slug}`}
            className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white text-xs font-semibold px-3.5 py-2 transition shadow-sm"
          >
            View Space
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
