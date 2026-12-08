"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Flag,
  GitCompareArrows,
  Heart,
  MapPin,
  Maximize2,
  MessageSquare,
  Share2,
  ShieldCheck,
  Star,
  Users,
  X,
} from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import { LeafletMap } from "@/components/ui/LeafletMap";
import { ListingCard, type ListingCardData } from "@/components/ui/ListingCard";
import { calculateBookingPrice, type DurationType } from "@/lib/engines/pricing";
import { computeEndDate } from "@/lib/engines/availability";
import { SPACE_TYPE_LABELS, VERIFICATION_CHECKLIST_ITEMS } from "@/lib/constants";
import { formatINR } from "@/lib/utils";
import { useAuth, useCompare, useToast } from "@/components/providers";

export default function ListingDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toggleCompare, compareIds } = useCompare();
  const { toast } = useToast();

  const { data, isLoading, error } = useQuery({
    queryKey: ["listing-detail", params.slug],
    queryFn: async () => {
      const res = await fetch(`/api/listings/${params.slug}`);
      if (!res.ok) throw new Error("Listing not found");
      return res.json();
    },
  });

  const listing = data?.listing;
  const similar: ListingCardData[] = data?.similar || [];

  // Booking widget state
  const [durationType, setDurationType] = useState<DurationType>("DAILY");
  const [durationUnits, setDurationUnits] = useState(3);
  const [startDateStr, setStartDateStr] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [guestsCount, setGuestsCount] = useState(4);
  const [purpose, setPurpose] = useState("");
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Modals
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquirySubject, setEnquirySubject] = useState("");
  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Pricing or photo mismatch");
  const [reportDetails, setReportDetails] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (listing?.slug) {
      try {
        const recent: string[] = JSON.parse(localStorage.getItem("venora_recent") || "[]");
        const next = [listing.slug, ...recent.filter((s) => s !== listing.slug)].slice(0, 6);
        localStorage.setItem("venora_recent", JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  }, [listing?.slug]);

  const breakdown = useMemo(() => {
    if (!listing) return null;
    return calculateBookingPrice({
      hourlyPrice: listing.hourlyPrice,
      dailyPrice: listing.dailyPrice,
      weeklyPrice: listing.weeklyPrice,
      monthlyPrice: listing.monthlyPrice,
      securityDeposit: listing.securityDeposit,
      durationType,
      durationUnits,
      includeDeposit: durationType === "MONTHLY",
      pricingRules: listing.pricingRules,
    });
  }, [listing, durationType, durationUnits]);

  const computedEndDate = useMemo(() => {
    const start = new Date(`${startDateStr}T09:00:00`);
    if (Number.isNaN(start.getTime())) return null;
    return computeEndDate(start, durationType, durationUnits);
  }, [startDateStr, durationType, durationUnits]);

  const handleBookingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("Please sign in to request a booking", "info");
      router.push(`/login?next=/listings/${listing.slug}`);
      return;
    }
    setSubmittingBooking(true);
    try {
      const startIso = new Date(`${startDateStr}T09:00:00`).toISOString();
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          durationType,
          durationUnits,
          startDate: startIso,
          guestsCount,
          purpose,
          includeDeposit: durationType === "MONTHLY",
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        toast(result.error || "Unable to submit booking request", "error");
        return;
      }
      toast(`Booking request ${result.booking.bookingCode} sent to host!`, "success");
      router.push("/dashboard/business?tab=bookings");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("Please sign in to message the host", "info");
      router.push(`/login?next=/listings/${listing.slug}`);
      return;
    }
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        subject: enquirySubject || `Enquiry about ${listing.title}`,
        message: enquiryMsg,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast("Enquiry sent! Opening your messages...", "success");
      setEnquiryOpen(false);
      router.push(`/dashboard/business?tab=messages&enquiry=${data.enquiry.id}`);
    } else {
      toast(data.error || "Failed to send enquiry", "error");
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      toast("Report submitted to Venora Trust & Safety.", "success");
      setReportOpen(false);
      setReportDetails("");
    } else {
      toast("Please provide report details.", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-10 space-y-6">
        <div className="glass-card h-96 animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <div className="glass-card-strong p-10 space-y-4">
          <h1 className="text-2xl font-extrabold">Space not found</h1>
          <Link href="/explore" className="inline-block rounded-xl bg-[#F28A1E] text-white px-5 py-2.5 font-semibold text-sm">
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const images: Array<{ id: string; url: string; caption?: string | null }> = listing.images || [];
  const blockedWindows = [
    ...(listing.availabilityBlocks || []),
    ...(listing.bookings || []).map((b: { startDate: string; endDate: string; status: string }) => ({
      startDate: b.startDate,
      endDate: b.endDate,
      reason: `Booked (${b.status})`,
    })),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-10">
      {/* Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[#F28A1E]"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              if (!user) return toast("Sign in to save spaces", "info");
              const res = await fetch("/api/saved", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ kind: "LISTING", listingId: listing.id }),
              });
              if (res.ok) {
                const d = await res.json();
                setSaved(d.saved);
                toast(d.saved ? "Saved to shortlist" : "Removed from shortlist", "success");
              }
            }}
            className="glass-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            {saved ? "Saved" : "Save"}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(listing.slug)}
            className={`glass-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              compareIds.includes(listing.slug) ? "border-[#F28A1E] text-[#F28A1E]" : ""
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare
          </button>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              toast("Share link copied to clipboard!", "success");
            }}
            className="glass-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="glass-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400"
          >
            <Flag className="h-3.5 w-3.5" />
            Report
          </button>
        </div>
      </div>

      {/* Gallery */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <button
          type="button"
          onClick={() => setLightboxIdx(0)}
          className="md:col-span-8 relative aspect-[16/9] rounded-[24px] overflow-hidden glass-card group cursor-zoom-in"
        >
          <SafeImage
            src={images[0]?.url}
            spaceType={listing.spaceType}
            alt={listing.title}
            className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
          />
          <span className="absolute bottom-3 right-3 rounded-full bg-black/60 text-white text-xs px-3 py-1 backdrop-blur-md">
            Click to enlarge ({images.length} photos)
          </span>
        </button>

        <div className="md:col-span-4 grid grid-cols-2 md:grid-cols-1 gap-4">
          {(images.slice(1, 3).length > 0 ? images.slice(1, 3) : [images[0]]).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setLightboxIdx(i + 1 < images.length ? i + 1 : 0)}
              className="relative aspect-[16/9] md:aspect-[16/8.6] rounded-[20px] overflow-hidden glass-card cursor-zoom-in"
            >
              <SafeImage
                src={img?.url}
                spaceType={listing.spaceType}
                alt={`${listing.title} gallery ${i + 2}`}
                className="h-full w-full object-cover hover:scale-105 transition duration-500"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Content + Sticky Booking Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Header summary */}
          <div className="glass-card-strong p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#123D2F] text-[#FBF6EA] px-3 py-1 text-xs font-semibold">
                {SPACE_TYPE_LABELS[listing.spaceType] || listing.spaceType}
              </span>
              {listing.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1F6B4F]/15 text-[#1F6B4F] dark:text-[#DDE8DF] border border-[#1F6B4F]/30 px-3 py-1 text-xs font-bold">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F28A1E]" />
                  Venora Verified
                </span>
              )}
              {listing.isDemo && (
                <span className="rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 px-3 py-1 text-xs font-semibold">
                  Seeded Pilot Demo Listing
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold">{listing.title}</h1>
            <p className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
              <MapPin className="h-4 w-4 text-[#F28A1E]" />
              {listing.address}, {listing.area}, {listing.city}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Capacity</span>
                <span className="font-bold text-sm inline-flex items-center gap-1 mt-0.5">
                  <Users className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E]" /> {listing.capacity} seats
                </span>
              </div>
              <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Floor Area</span>
                <span className="font-bold text-sm inline-flex items-center gap-1 mt-0.5">
                  <Maximize2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E]" /> {listing.areaSqFt.toLocaleString("en-IN")} sq ft
                </span>
              </div>
              <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Rating</span>
                <span className="font-bold text-sm inline-flex items-center gap-1 mt-0.5">
                  <Star className="h-4 w-4 fill-[#F28A1E] text-[#F28A1E]" />{" "}
                  {listing.avgRating > 0 ? `${listing.avgRating} (${listing.reviewCount})` : "New"}
                </span>
              </div>
              <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3">
                <span className="text-[11px] text-[var(--text-secondary)] block">Cancellation</span>
                <span className="font-bold text-sm mt-0.5 block">{listing.cancellationPolicy}</span>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] pt-2">
              {listing.description}
            </p>
          </div>

          {/* Pricing Matrix */}
          <div className="glass-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Flexible Rate Card</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Hourly", val: listing.hourlyPrice || Math.round((listing.dailyPrice || listing.monthlyPrice / 22) / 8) },
                { label: "Daily", val: listing.dailyPrice || Math.round(listing.monthlyPrice / 22) },
                { label: "Weekly", val: listing.weeklyPrice || Math.round((listing.dailyPrice || listing.monthlyPrice / 22) * 5.5) },
                { label: "Monthly", val: listing.monthlyPrice },
              ].map((tier) => (
                <div key={tier.label} className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3.5">
                  <span className="text-xs text-[var(--text-secondary)]">{tier.label}</span>
                  <p className="text-base font-extrabold mt-0.5">{formatINR(tier.val)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Amenities & Rules */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Amenities &amp; House Rules</h2>
            <div className="flex flex-wrap gap-2">
              {(listing.amenities || []).map((am: string) => (
                <span
                  key={am}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-white/10 border border-[var(--glass-border)] px-3 py-1.5 text-xs font-semibold"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B4F] dark:text-[#F28A1E]" />
                  {am}
                </span>
              ))}
            </div>
            {listing.rules && (
              <div className="rounded-2xl bg-white/50 dark:bg-white/5 border border-[var(--glass-border)] p-4 text-xs sm:text-sm text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)] block mb-1">Space Rules:</strong>
                {listing.rules}
              </div>
            )}
          </div>

          {/* Public Verification Checklist */}
          <div className="glass-card p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#F28A1E]" />
              <h2 className="text-lg font-extrabold">Verification Checklist</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {VERIFICATION_CHECKLIST_ITEMS.map((item) => {
                const passed = Boolean(listing.verificationChecklist?.[item.key]);
                return (
                  <div
                    key={item.key}
                    className="flex items-center gap-2 text-xs rounded-xl bg-white/55 dark:bg-white/5 border border-[var(--glass-border)] p-3"
                  >
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                    )}
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Availability Calendar & Map */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#F28A1E]" />
              Availability &amp; Blocked Windows
            </h2>
            {blockedWindows.length === 0 ? (
              <p className="text-sm text-[#1F6B4F] dark:text-[#DDE8DF] font-medium">
                Open schedule — no blocked dates currently on the calendar.
              </p>
            ) : (
              <div className="space-y-2">
                {blockedWindows.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs rounded-xl bg-rose-500/10 border border-rose-500/20 px-3.5 py-2"
                  >
                    <span className="font-semibold">
                      {new Date(w.startDate).toLocaleDateString("en-IN")} &rarr;{" "}
                      {new Date(w.endDate).toLocaleDateString("en-IN")}
                    </span>
                    <span className="uppercase tracking-wider font-bold text-rose-600 dark:text-rose-300">
                      {w.reason}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <LeafletMap
              pins={[
                {
                  id: listing.id,
                  title: listing.title,
                  area: listing.area,
                  city: listing.city,
                  latitude: listing.latitude,
                  longitude: listing.longitude,
                  monthlyPrice: listing.monthlyPrice,
                },
              ]}
              center={[listing.latitude, listing.longitude]}
              zoom={14}
              heightClass="h-[280px]"
            />
          </div>

          {/* Host Card */}
          <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-[#F28A1E]">Verified Host</span>
              <h3 className="text-lg font-extrabold">{listing.owner?.name}</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{listing.owner?.bio}</p>
            </div>
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="shrink-0 rounded-xl bg-[#123D2F] text-[#FBF6EA] px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 hover:bg-[#1F6B4F] transition"
            >
              <MessageSquare className="h-4 w-4 text-[#F28A1E]" />
              Message Host
            </button>
          </div>

          {/* Reviews */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">
              Reviews ({listing.reviews?.length || 0})
            </h2>
            {(!listing.reviews || listing.reviews.length === 0) ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No completed-stay reviews yet. Reviews unlock automatically once a booking completes.
              </p>
            ) : (
              <div className="space-y-4">
                {listing.reviews.map(
                  (rev: {
                    id: string;
                    rating: number;
                    title?: string | null;
                    comment: string;
                    ownerReply?: string | null;
                    author?: { profile?: { fullName: string } | null };
                  }) => (
                    <div key={rev.id} className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{rev.author?.profile?.fullName || "Business Seeker"}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F28A1E]">
                          <Star className="h-3.5 w-3.5 fill-current" /> {rev.rating}.0
                        </span>
                      </div>
                      {rev.title && <p className="font-semibold text-sm">{rev.title}</p>}
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{rev.comment}</p>
                      {rev.ownerReply && (
                        <div className="mt-2 pl-3 border-l-2 border-[#1F6B4F] text-xs text-[var(--text-secondary)]">
                          <strong>Host reply:</strong> {rev.ownerReply}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Glass Booking Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="glass-card-strong p-6 space-y-5 shadow-2xl">
            <div className="flex items-baseline justify-between border-b border-[var(--glass-border)] pb-4">
              <div>
                <span className="text-2xl font-extrabold">{formatINR(breakdown?.unitRate || listing.monthlyPrice)}</span>
                <span className="text-xs text-[var(--text-secondary)]"> / {durationType.toLowerCase()}</span>
              </div>
              <span className="text-xs font-semibold text-[#1F6B4F] dark:text-[#F28A1E]">
                Zero brokerage
              </span>
            </div>

            <form onSubmit={handleBookingRequest} className="space-y-4">
              <div className="grid grid-cols-4 gap-1.5">
                {(["HOURLY", "DAILY", "WEEKLY", "MONTHLY"] as DurationType[]).map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setDurationType(dt)}
                    className={`rounded-xl py-2 text-xs font-bold border transition ${
                      durationType === dt
                        ? "bg-[#123D2F] text-white border-[#123D2F]"
                        : "border-[var(--glass-border)] hover:border-[#F28A1E]"
                    }`}
                  >
                    {dt.charAt(0) + dt.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold">Start Date</span>
                  <input
                    type="date"
                    required
                    value={startDateStr}
                    onChange={(e) => setStartDateStr(e.target.value)}
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs font-medium"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold">
                    Units ({durationType.toLowerCase()})
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={durationUnits}
                    onChange={(e) => setDurationUnits(Math.max(1, Number(e.target.value)))}
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs font-medium"
                  />
                </label>
              </div>

              {computedEndDate && (
                <p className="text-xs text-[var(--text-secondary)]">
                  Estimated checkout: <strong>{computedEndDate.toLocaleDateString("en-IN")}</strong>
                </p>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-bold">Team / Guests Size (Max {listing.capacity})</span>
                <input
                  type="number"
                  min={1}
                  max={listing.capacity}
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Math.min(listing.capacity, Math.max(1, Number(e.target.value))))}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-medium"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold">Use Case / Purpose</span>
                <input
                  type="text"
                  placeholder="e.g. Product team sprint, weekend D2C pop-up..."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-medium"
                />
              </label>

              {/* Live Price Breakdown */}
              {breakdown && (
                <div className="rounded-2xl bg-white/65 dark:bg-white/5 border border-[var(--glass-border)] p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span>
                      Base ({formatINR(breakdown.unitRate)} &times; {breakdown.durationUnits})
                    </span>
                    <span className="font-semibold">{formatINR(breakdown.subtotal)}</span>
                  </div>
                  {breakdown.discountAmount > 0 && (
                    <div className="flex justify-between text-[#1F6B4F] dark:text-[#DDE8DF]">
                      <span>Duration Discount</span>
                      <span>-{formatINR(breakdown.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Platform Service Fee ({breakdown.serviceFeePercent}%)</span>
                    <span>{formatINR(breakdown.serviceFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST ({breakdown.gstPercent}%)</span>
                    <span>{formatINR(breakdown.gstAmount)}</span>
                  </div>
                  {breakdown.depositAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Refundable Deposit</span>
                      <span>{formatINR(breakdown.depositAmount)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[var(--glass-border)] flex justify-between text-sm font-extrabold">
                    <span>Total Payable</span>
                    <span className="text-[#F28A1E]">{formatINR(breakdown.totalAmount)}</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingBooking}
                className="w-full rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold py-3 text-sm shadow-lg transition disabled:opacity-60"
              >
                {submittingBooking ? "Submitting Request..." : "Request Booking"}
              </button>

              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="w-full rounded-xl border border-[var(--glass-border)] hover:border-[#123D2F] font-bold py-2.5 text-xs transition"
              >
                Send Enquiry First
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Similar Spaces */}
      {similar.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="text-2xl font-extrabold">Similar NCR Spaces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.map((s) => (
              <ListingCard key={s.id} listing={s} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-5 right-5 h-10 w-10 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <SafeImage
              src={images[lightboxIdx]?.url}
              spaceType={listing.spaceType}
              alt={listing.title}
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
          </div>
        </div>
      )}

      {/* Enquiry Modal */}
      {enquiryOpen && (
        <div className="fixed inset-0 z-[95] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card-strong max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Send Enquiry to Host</h3>
              <button type="button" onClick={() => setEnquiryOpen(false)} aria-label="Close enquiry modal">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSendEnquiry} className="space-y-3">
              <input
                type="text"
                placeholder="Subject (e.g. Custom 2-month layout)"
                value={enquirySubject}
                onChange={(e) => setEnquirySubject(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={4}
                required
                placeholder="Ask about parking passes, setup hours, branding, or custom duration pricing..."
                value={enquiryMsg}
                onChange={(e) => setEnquiryMsg(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#F28A1E] text-white font-bold py-2.5 text-sm"
              >
                Send Enquiry
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-[95] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card-strong max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Report Listing</h3>
              <button type="button" onClick={() => setReportOpen(false)} aria-label="Close report modal">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleReport} className="space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="Pricing or photo mismatch">Pricing or photo mismatch</option>
                <option value="Space unavailable / duplicate">Space unavailable / duplicate</option>
                <option value="Safety or compliance concern">Safety or compliance concern</option>
              </select>
              <textarea
                rows={3}
                required
                placeholder="Share details for Venora Trust & Safety..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button type="submit" className="w-full rounded-xl bg-rose-600 text-white font-bold py-2.5 text-sm">
                Submit Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
