"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Star,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useAuth, useToast } from "@/components/providers";
import { formatINR } from "@/lib/utils";
import { MessagesPanel } from "@/components/dashboard/MessagesPanel";
import { AddListingWizard } from "@/components/dashboard/AddListingWizard";

const OWNER_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "listings", label: "My Listings", icon: Building2 },
  { id: "add", label: "Add Listing", icon: PlusCircle },
  { id: "requests", label: "Booking Requests", icon: Inbox },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "earnings", label: "Earnings & Payouts", icon: Wallet },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "verification", label: "Verification", icon: ShieldCheck },
  { id: "profile", label: "Profile & Bank", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
] as const;

function OwnerDashboardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading, refreshUser } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState(params.get("tab") || "overview");

  // Counter offer modal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [counterBooking, setCounterBooking] = useState<any | null>(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterNote, setCounterNote] = useState("");

  // Calendar block state
  const [blockListingId, setBlockListingId] = useState("");
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("MAINTENANCE");

  // Review reply state
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  // Bank profile state
  const [bankName, setBankName] = useState("");
  const [bankAcc, setBankAcc] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [upiId, setUpiId] = useState("");

  useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?next=/dashboard/owner");
    } else if (!loading && user && user.role === "BUSINESS") {
      router.replace("/dashboard/business");
    }
    if (user?.profile) {
      setBankName(user.profile.bankAccountName || "");
      setBankAcc(user.profile.bankAccountNo || "");
      setBankIfsc(user.profile.bankIfsc || "");
      setUpiId(user.profile.upiId || "");
    }
  }, [user, loading, router]);

  const { data: analyticsData, refetch: refetchAnalytics } = useQuery({
    queryKey: ["owner-analytics", user?.id],
    enabled: Boolean(user && (user.role === "OWNER" || user.role === "ADMIN")),
    queryFn: async () => (await fetch("/api/owner/analytics")).json(),
  });

  const { data: bookingsData, refetch: refetchBookings } = useQuery({
    queryKey: ["owner-bookings", user?.id],
    enabled: Boolean(user && (user.role === "OWNER" || user.role === "ADMIN")),
    queryFn: async () => (await fetch("/api/bookings?scope=owner")).json(),
  });

  const { data: calendarData, refetch: refetchCalendar } = useQuery({
    queryKey: ["owner-calendar", user?.id],
    enabled: Boolean(user && (user.role === "OWNER" || user.role === "ADMIN")),
    queryFn: async () => (await fetch("/api/owner/calendar")).json(),
  });

  const { data: notifData, refetch: refetchNotifs } = useQuery({
    queryKey: ["owner-notifs", user?.id],
    enabled: Boolean(user),
    queryFn: async () => (await fetch("/api/notifications")).json(),
  });

  const summary = analyticsData?.summary || {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const listings: any[] = useMemo(() => analyticsData?.listings || [], [analyticsData?.listings]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payouts: any[] = analyticsData?.payouts || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const verifications: any[] = analyticsData?.verifications || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reviews: any[] = analyticsData?.reviews || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bookings: any[] = bookingsData?.bookings || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blocks: any[] = calendarData?.blocks || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const notifications: any[] = notifData?.notifications || [];

  useEffect(() => {
    if (!blockListingId && listings.length > 0) {
      setBlockListingId(listings[0].id);
    }
  }, [listings, blockListingId]);

  const handleBookingAction = async (id: string, action: string, extra?: Record<string, unknown>) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const d = await res.json();
    if (res.ok) {
      toast(`Booking updated (${action})`, "success");
      setCounterBooking(null);
      await refetchBookings();
      await refetchAnalytics();
    } else {
      toast(d.error || "Action failed", "error");
    }
  };

  if (loading || !user) {
    return <div className="mx-auto max-w-7xl p-10"><div className="glass-card h-80 animate-pulse" /></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-6">
      <div className="glass-card-strong p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">Property Owner Hub</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{user.profile?.fullName || user.email}</h1>
        </div>
        <button
          type="button"
          onClick={() => setTab("add")}
          className="rounded-xl bg-[#F28A1E] text-white px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 self-start"
        >
          <PlusCircle className="h-4 w-4" /> Add New Space
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {OWNER_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 transition ${
                tab === t.id ? "bg-[#123D2F] text-[#FBF6EA]" : "glass-card hover:border-[#F28A1E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Total Spaces", val: summary.totalListings ?? 0 },
              { label: "Verified", val: summary.verifiedListings ?? 0 },
              { label: "Total Views", val: summary.totalViews ?? 0 },
              { label: "Enquiries", val: summary.enquiriesCount ?? 0 },
              { label: "Pending Requests", val: summary.pendingRequests ?? 0 },
              { label: "Settled Payouts", val: formatINR(summary.settledEarnings ?? 0) },
            ].map((kpi) => (
              <div key={kpi.label} className="glass-card p-4">
                <span className="text-[11px] text-[var(--text-secondary)]">{kpi.label}</span>
                <p className="text-xl font-extrabold mt-1">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="glass-card p-6 space-y-3">
            <h2 className="font-extrabold text-lg">Pending &amp; Recent Booking Requests</h2>
            {bookings.slice(0, 5).map((b) => (
              <div key={b.id} className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm">{b.listing?.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {b.bookingCode} · {b.businessUser?.profile?.fullName || b.businessUser?.email} · {formatINR(b.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#123D2F]/10 dark:bg-white/10 px-3 py-1 text-xs font-bold">{b.status}</span>
                  {b.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, "APPROVE")}
                      className="rounded-xl bg-[#1F6B4F] text-white px-3 py-1.5 text-xs font-bold"
                    >
                      Approve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MY LISTINGS */}
      {tab === "listings" && (
        <div className="space-y-4">
          {listings.map((l) => (
            <div key={l.id} className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#123D2F] text-white px-2.5 py-0.5 text-[11px] font-bold">{l.status}</span>
                  {l.isVerified && <span className="text-xs font-bold text-[#1F6B4F] dark:text-[#F28A1E]">Verified</span>}
                  <span className="text-xs text-[var(--text-secondary)]">{l.visibilityTier}</span>
                </div>
                <Link href={`/listings/${l.slug}`} className="text-lg font-extrabold hover:text-[#F28A1E] block mt-1">
                  {l.title}
                </Link>
                <p className="text-xs text-[var(--text-secondary)]">
                  {l.area}, {l.city} · {formatINR(l.monthlyPrice)}/mo · {l.viewsCount} views
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = l.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
                    const res = await fetch(`/api/listings/${l.slug}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ status: nextStatus }),
                    });
                    if (res.ok) {
                      toast(`Listing ${nextStatus}`, "success");
                      refetchAnalytics();
                    }
                  }}
                  className="rounded-xl glass-card px-3.5 py-2 text-xs font-bold"
                >
                  {l.status === "ACTIVE" ? "Pause" : "Activate"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const nextTier = l.visibilityTier === "STANDARD" ? "FEATURED" : l.visibilityTier === "FEATURED" ? "SPOTLIGHT" : "STANDARD";
                    const res = await fetch(`/api/listings/${l.slug}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ visibilityTier: nextTier }),
                    });
                    if (res.ok) {
                      toast(`Visibility switched to ${nextTier}`, "success");
                      refetchAnalytics();
                    }
                  }}
                  className="rounded-xl bg-[#F28A1E]/15 text-[#b85f06] dark:text-[#F9E3D3] px-3.5 py-2 text-xs font-bold"
                >
                  Cycle Tier ({l.visibilityTier})
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch(`/api/listings/${l.slug}`, { method: "DELETE" });
                    if (res.ok) {
                      toast("Listing deleted", "info");
                      refetchAnalytics();
                    }
                  }}
                  className="rounded-xl border border-rose-500/30 text-rose-600 px-3.5 py-2 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD LISTING WIZARD */}
      {tab === "add" && (
        <AddListingWizard
          onCreated={() => {
            refetchAnalytics();
            setTab("listings");
          }}
        />
      )}

      {/* BOOKING REQUESTS */}
      {tab === "requests" && (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="glass-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#F28A1E]">{b.bookingCode}</span>
                  <span className="rounded-full bg-[#123D2F] text-white px-2.5 py-0.5 text-[11px] font-bold">{b.status}</span>
                </div>
                <p className="font-extrabold text-base">{b.listing?.title}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Seeker: {b.businessUser?.profile?.fullName || b.businessUser?.email} · {b.guestsCount} guests ·{" "}
                  {new Date(b.startDate).toLocaleDateString("en-IN")} &rarr; {new Date(b.endDate).toLocaleDateString("en-IN")} ·{" "}
                  <strong>{formatINR(b.totalAmount)}</strong>
                </p>
                {b.purpose && <p className="text-xs italic text-[var(--text-secondary)]">Purpose: {b.purpose}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                {["PENDING", "COUNTERED"].includes(b.status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, "APPROVE")}
                      className="rounded-xl bg-[#1F6B4F] text-white px-3.5 py-2 text-xs font-bold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCounterBooking(b);
                        setCounterPrice(String(b.baseAmount));
                        setCounterNote("");
                      }}
                      className="rounded-xl bg-[#F28A1E] text-white px-3.5 py-2 text-xs font-bold"
                    >
                      Counter-Offer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, "REJECT", { note: "Dates unavailable" })}
                      className="rounded-xl border border-rose-500/30 text-rose-600 px-3.5 py-2 text-xs font-bold"
                    >
                      Reject
                    </button>
                  </>
                )}
                {b.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => handleBookingAction(b.id, "COMPLETE")}
                    className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CALENDAR BLOCKER */}
      {tab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/owner/calendar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  listingId: blockListingId,
                  startDate: new Date(`${blockStart}T00:00:00`).toISOString(),
                  endDate: new Date(`${blockEnd}T23:59:59`).toISOString(),
                  reason: blockReason,
                }),
              });
              if (res.ok) {
                toast("Dates blocked on availability calendar!", "success");
                refetchCalendar();
              } else {
                const d = await res.json();
                toast(d.error || "Failed to block dates", "error");
              }
            }}
            className="lg:col-span-5 glass-card p-6 space-y-4"
          >
            <h2 className="text-lg font-extrabold">Block Unavailable Dates</h2>
            <select value={blockListingId} onChange={(e) => setBlockListingId(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
              {listings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" required value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs" />
              <input type="date" required value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs" />
            </div>
            <select value={blockReason} onChange={(e) => setBlockReason(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
              <option value="OWNER_BLOCKED">Owner Private Use</option>
              <option value="MAINTENANCE">Maintenance / Fit-out</option>
            </select>
            <button type="submit" className="w-full rounded-xl bg-[#F28A1E] text-white py-2.5 text-xs font-bold">
              Block Dates
            </button>
          </form>

          <div className="lg:col-span-7 glass-card p-6 space-y-3">
            <h2 className="text-lg font-extrabold">Current Calendar Blocks</h2>
            {blocks.map((blk) => (
              <div key={blk.id} className="rounded-xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold">{blk.listing?.title}</p>
                  <p className="text-[var(--text-secondary)]">
                    {new Date(blk.startDate).toLocaleDateString("en-IN")} &rarr; {new Date(blk.endDate).toLocaleDateString("en-IN")} · {blk.reason}
                  </p>
                </div>
                {blk.reason !== "BOOKED" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/owner/calendar?blockId=${blk.id}`, { method: "DELETE" });
                      refetchCalendar();
                    }}
                    className="text-rose-500 font-bold"
                  >
                    Unblock
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MESSAGES */}
      {tab === "messages" && <MessagesPanel initialEnquiryId={params.get("enquiry")} />}

      {/* EARNINGS & PAYOUTS */}
      {tab === "earnings" && (
        <div className="glass-card p-6 space-y-4 overflow-x-auto">
          <div className="flex flex-wrap gap-6">
            <div>
              <span className="text-xs text-[var(--text-secondary)]">Settled Payouts</span>
              <p className="text-2xl font-extrabold text-[#1F6B4F] dark:text-[#DDE8DF]">{formatINR(summary.settledEarnings ?? 0)}</p>
            </div>
            <div>
              <span className="text-xs text-[var(--text-secondary)]">Pending Settlement</span>
              <p className="text-2xl font-extrabold text-[#F28A1E]">{formatINR(summary.pendingEarnings ?? 0)}</p>
            </div>
          </div>

          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-4">Listing</th>
                <th className="py-2 pr-4">Gross</th>
                <th className="py-2 pr-4">Platform Fee</th>
                <th className="py-2 pr-4">Net Payout</th>
                <th className="py-2">Status / UTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-semibold">{p.booking?.listing?.title}</td>
                  <td className="py-2.5 pr-4">{formatINR(p.grossAmount)}</td>
                  <td className="py-2.5 pr-4">{formatINR(p.platformFee)}</td>
                  <td className="py-2.5 pr-4 font-bold">{formatINR(p.netAmount)}</td>
                  <td className="py-2.5">{p.status} {p.reference ? `(${p.reference})` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* REVIEWS */}
      {tab === "reviews" && (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="glass-card p-5 space-y-2">
              <div className="flex justify-between">
                <p className="font-extrabold text-sm">{rev.listing?.title}</p>
                <span className="text-xs font-bold text-[#F28A1E]">{rev.rating} / 5 Stars</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{rev.comment}</p>
              {rev.ownerReply ? (
                <p className="text-xs font-semibold text-[#1F6B4F] dark:text-[#DDE8DF]">Your reply: {rev.ownerReply}</p>
              ) : (
                <div className="flex gap-2 pt-1">
                  <input
                    value={replyTextMap[rev.id] || ""}
                    onChange={(e) => setReplyTextMap((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                    placeholder="Write host reply..."
                    className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/reviews", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ reviewId: rev.id, reply: replyTextMap[rev.id] }),
                      });
                      if (res.ok) {
                        toast("Reply posted!", "success");
                        refetchAnalytics();
                      }
                    }}
                    className="rounded-xl bg-[#123D2F] text-white px-3.5 py-1.5 text-xs font-bold"
                  >
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* VERIFICATION TRACKER */}
      {tab === "verification" && (
        <div className="space-y-4">
          {verifications.map((vr) => {
            const checklist = JSON.parse(vr.checklistJson || "{}");
            return (
              <div key={vr.id} className="glass-card p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-[#F28A1E]" />
                    {vr.listing?.title}
                  </h3>
                  <span className="rounded-full bg-[#123D2F] text-white px-3 py-1 text-xs font-bold">{vr.status}</span>
                </div>
                {vr.reviewerNotes && <p className="text-xs text-[var(--text-secondary)]">Ops Note: {vr.reviewerNotes}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(checklist).map(([k, v]) => (
                    <span key={k} className="inline-flex items-center gap-1 text-[11px] rounded-full bg-white/60 dark:bg-white/10 px-2.5 py-1">
                      <CheckCircle2 className={`h-3 w-3 ${v ? "text-[#1F6B4F]" : "text-gray-400"}`} />
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BANK & PROFILE */}
      {tab === "profile" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/auth/me", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bankAccountName: bankName,
                bankAccountNo: bankAcc,
                bankIfsc: bankIfsc,
                upiId,
              }),
            });
            if (res.ok) {
              await refreshUser();
              toast("Payout bank details saved!", "success");
            }
          }}
          className="glass-card p-6 max-w-xl space-y-4"
        >
          <h2 className="text-lg font-extrabold">Host Bank &amp; UPI Payout Details</h2>
          <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Account Holder / Entity Name" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          <input value={bankAcc} onChange={(e) => setBankAcc(e.target.value)} placeholder="Account Number" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} placeholder="IFSC Code" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
            <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="UPI ID" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <button type="submit" className="rounded-xl bg-[#F28A1E] text-white font-bold px-5 py-2.5 text-sm">
            Save Bank Details
          </button>
        </form>
      )}

      {/* NOTIFICATIONS */}
      {tab === "notifications" && (
        <div className="glass-card p-6 space-y-3">
          <div className="flex justify-between">
            <h2 className="text-lg font-extrabold">Notifications</h2>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/notifications", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ markAll: true }),
                });
                refetchNotifs();
              }}
              className="text-xs font-bold text-[#F28A1E]"
            >
              Mark all read
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className="rounded-xl p-3 border border-[var(--glass-border)]">
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* COUNTER OFFER MODAL */}
      {counterBooking && (
        <div className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleBookingAction(counterBooking.id, "COUNTER", {
                counterPrice: Number(counterPrice),
                note: counterNote,
              });
            }}
            className="glass-card-strong max-w-md w-full p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-extrabold">Send Counter-Offer</h3>
              <button type="button" onClick={() => setCounterBooking(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Proposed Base Rental (INR)</span>
              <input
                type="number"
                required
                value={counterPrice}
                onChange={(e) => setCounterPrice(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
              />
            </label>
            <textarea
              rows={3}
              required
              placeholder="Explain custom terms or discount..."
              value={counterNote}
              onChange={(e) => setCounterNote(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-[#F28A1E] text-white py-2.5 text-sm font-bold">
              Send Counter-Offer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading Host Hub...</div>}>
      <OwnerDashboardInner />
    </Suspense>
  );
}
