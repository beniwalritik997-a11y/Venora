"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Bookmark,
  Calendar,
  CreditCard,
  Download,
  LayoutDashboard,
  MessageSquare,
  Search,
  Star,
  User,
  X,
} from "lucide-react";
import { useAuth, useToast } from "@/components/providers";
import { formatINR } from "@/lib/utils";
import { MessagesPanel } from "@/components/dashboard/MessagesPanel";
import { ListingCard } from "@/components/ui/ListingCard";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "bookings", label: "My Bookings", icon: Calendar },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "profile", label: "Profile & GST", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
] as const;

function BusinessDashboardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading, refreshUser } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState(params.get("tab") || "overview");

  // Payment modal state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [payingBooking, setPayingBooking] = useState<any | null>(null);
  const [useMockPay, setUseMockPay] = useState(true);
  const [payLoading, setPayLoading] = useState(false);

  // Review modal state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [reviewBooking, setReviewBooking] = useState<any | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  // Reschedule modal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rescheduleBooking, setRescheduleBooking] = useState<any | null>(null);
  const [newStartDate, setNewStartDate] = useState("");

  // Profile form state
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("Gurugram");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?next=/dashboard/business");
    }
    if (user) {
      setFullName(user.profile?.fullName || "");
      setCity(user.profile?.city || "Gurugram");
      setPhone(user.phone || "");
      setCompanyName(user.company?.name || "");
      setGstNumber(user.company?.gstNumber || "");
    }
  }, [user, loading, router]);

  const { data: bookingsData, refetch: refetchBookings } = useQuery({
    queryKey: ["business-bookings", user?.id],
    enabled: Boolean(user),
    queryFn: async () => (await fetch("/api/bookings?scope=business")).json(),
  });

  const { data: savedData, refetch: refetchSaved } = useQuery({
    queryKey: ["business-saved", user?.id],
    enabled: Boolean(user),
    queryFn: async () => (await fetch("/api/saved")).json(),
  });

  const { data: notifData, refetch: refetchNotif } = useQuery({
    queryKey: ["business-notifs", user?.id],
    enabled: Boolean(user),
    queryFn: async () => (await fetch("/api/notifications")).json(),
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bookings: any[] = bookingsData?.bookings || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const savedListings: any[] = savedData?.savedListings || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const savedSearches: any[] = savedData?.savedSearches || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const notifications: any[] = notifData?.notifications || [];

  const handlePayment = async (simulateFail: boolean) => {
    if (!payingBooking) return;
    setPayLoading(true);
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: payingBooking.id, useMock: useMockPay }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        toast(orderData.error || "Order creation failed", "error");
        return;
      }

      const verifyRes = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentRecordId: orderData.payment.id,
          orderId: orderData.orderId,
          simulateFail,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        toast(verifyData.error || "Payment failed", "error");
        return;
      }
      toast(`Payment confirmed! Invoice ${verifyData.invoiceNumber} ready.`, "success");
      setPayingBooking(null);
      await refetchBookings();
    } finally {
      setPayLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL", note: "Cancelled by business seeker" }),
    });
    const d = await res.json();
    if (res.ok) {
      toast("Booking cancelled and refund processed per listing policy.", "info");
      await refetchBookings();
    } else {
      toast(d.error || "Could not cancel", "error");
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleBooking || !newStartDate) return;
    const res = await fetch(`/api/bookings/${rescheduleBooking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RESCHEDULE", newStartDate: new Date(`${newStartDate}T09:00:00`).toISOString() }),
    });
    const d = await res.json();
    if (res.ok) {
      toast("Booking rescheduled!", "success");
      setRescheduleBooking(null);
      await refetchBookings();
    } else {
      toast(d.error || "Conflict on selected date", "error");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: reviewBooking.id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      toast("Review published! Thank you.", "success");
      setReviewBooking(null);
      setReviewTitle("");
      setReviewComment("");
      await refetchBookings();
    } else {
      toast(d.error || "Failed to submit review", "error");
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        city,
        phone,
        ...(companyName ? { company: { name: companyName, gstNumber } } : {}),
      }),
    });
    if (res.ok) {
      await refreshUser();
      toast("Profile & company GST details updated!", "success");
    } else {
      toast("Could not save profile", "error");
    }
  };

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="glass-card h-80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="glass-card-strong p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">Business Seeker Workspace</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{user.profile?.fullName || user.email}</h1>
        </div>
        <Link
          href="/explore"
          className="rounded-xl bg-[#F28A1E] text-white px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 self-start"
        >
          <Search className="h-4 w-4" /> Find New Space
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 transition ${
                tab === item.id ? "bg-[#123D2F] text-[#FBF6EA]" : "glass-card hover:border-[#F28A1E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Bookings", val: bookings.length },
              { label: "Confirmed / Paid", val: bookings.filter((b) => ["PAID", "CONFIRMED", "COMPLETED"].includes(b.status)).length },
              { label: "Pending / Action Needed", val: bookings.filter((b) => ["PENDING", "APPROVED", "COUNTERED"].includes(b.status)).length },
              { label: "Saved Spaces", val: savedListings.length },
            ].map((k) => (
              <div key={k.label} className="glass-card p-5">
                <span className="text-xs text-[var(--text-secondary)]">{k.label}</span>
                <p className="text-3xl font-extrabold mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="glass-card p-6 space-y-3">
            <h2 className="font-extrabold text-lg">Actionable Bookings</h2>
            {bookings.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-sm">{b.listing?.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {b.bookingCode} · {new Date(b.startDate).toLocaleDateString("en-IN")} &rarr;{" "}
                    {new Date(b.endDate).toLocaleDateString("en-IN")} · {formatINR(b.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#123D2F]/10 dark:bg-white/10 px-3 py-1 text-xs font-bold">
                    {b.status}
                  </span>
                  {["APPROVED", "COUNTERED"].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => setPayingBooking(b)}
                      className="rounded-xl bg-[#F28A1E] text-white px-3.5 py-1.5 text-xs font-bold"
                    >
                      Pay Now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOOKINGS */}
      {tab === "bookings" && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="glass-card p-8 text-center">No bookings yet. Explore NCR spaces to make your first request.</div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="glass-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#F28A1E]">{b.bookingCode}</span>
                    <span className="rounded-full bg-[#123D2F] text-white px-2.5 py-0.5 text-[11px] font-bold">
                      {b.status}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {b.durationUnits} {b.durationType}
                    </span>
                  </div>
                  <Link href={`/listings/${b.listing?.slug}`} className="text-lg font-extrabold hover:text-[#F28A1E] block">
                    {b.listing?.title}
                  </Link>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {new Date(b.startDate).toLocaleDateString("en-IN")} &rarr;{" "}
                    {new Date(b.endDate).toLocaleDateString("en-IN")} · Total:{" "}
                    <strong>{formatINR(b.totalAmount)}</strong>
                  </p>
                  {b.counterMessage && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                      Host counter note: {b.counterMessage} ({formatINR(b.counterPrice)})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {["APPROVED", "COUNTERED"].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => setPayingBooking(b)}
                      className="rounded-xl bg-[#F28A1E] text-white px-4 py-2 text-xs font-bold"
                    >
                      Pay {formatINR(b.totalAmount)}
                    </button>
                  )}

                  {["PAID", "CONFIRMED", "COMPLETED"].includes(b.status) && (
                    <a
                      href={`/api/invoices/${b.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="h-3.5 w-3.5" /> Invoice PDF
                    </a>
                  )}

                  {b.status === "COMPLETED" && (!b.reviews || b.reviews.length === 0) && (
                    <button
                      type="button"
                      onClick={() => setReviewBooking(b)}
                      className="rounded-xl bg-[#1F6B4F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Star className="h-3.5 w-3.5" /> Write Review
                    </button>
                  )}

                  {["PENDING", "APPROVED", "COUNTERED", "CONFIRMED"].includes(b.status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleBooking(b);
                          setNewStartDate(new Date(b.startDate).toISOString().slice(0, 10));
                        }}
                        className="rounded-xl glass-card px-3.5 py-2 text-xs font-semibold"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b.id)}
                        className="rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-300 px-3.5 py-2 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MESSAGES */}
      {tab === "messages" && <MessagesPanel initialEnquiryId={params.get("enquiry")} />}

      {/* SAVED */}
      {tab === "saved" && (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Saved Spaces ({savedListings.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {savedListings.map((s) => (
                <ListingCard key={s.id} listing={s.listing} initialSaved />
              ))}
            </div>
          </div>

          <div className="glass-card p-6 space-y-3">
            <h2 className="text-xl font-extrabold">Saved Searches ({savedSearches.length})</h2>
            {savedSearches.map((sr) => {
              const qp = JSON.parse(sr.queryParams || "{}");
              const url = `/explore?${new URLSearchParams(
                Object.entries(qp)
                  .filter(([, v]) => v && v !== "ALL")
                  .map(([k, v]) => [k, String(v)])
              ).toString()}`;
              return (
                <div key={sr.id} className="flex items-center justify-between rounded-xl bg-white/60 dark:bg-white/5 p-3 text-sm">
                  <span className="font-bold">{sr.name}</span>
                  <div className="flex gap-2">
                    <Link href={url} className="text-xs font-bold text-[#F28A1E]">
                      Open Search
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/saved?searchId=${sr.id}`, { method: "DELETE" });
                        refetchSaved();
                      }}
                      className="text-xs text-rose-500"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === "payments" && (
        <div className="glass-card p-6 overflow-x-auto">
          <h2 className="text-lg font-extrabold mb-4">Payment History</h2>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-4">Booking</th>
                <th className="py-2 pr-4">Space</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Provider / Status</th>
                <th className="py-2">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {bookings
                .filter((b) => b.payments?.length > 0)
                .map((b) => {
                  const p = b.payments[0];
                  return (
                    <tr key={b.id}>
                      <td className="py-3 pr-4 font-mono font-bold">{b.bookingCode}</td>
                      <td className="py-3 pr-4">{b.listing?.title}</td>
                      <td className="py-3 pr-4 font-bold">{formatINR(p.amount)}</td>
                      <td className="py-3 pr-4">
                        {p.provider} · {p.status}
                      </td>
                      <td className="py-3">
                        <a href={`/api/invoices/${b.id}`} target="_blank" rel="noreferrer" className="text-[#F28A1E] font-bold underline">
                          {p.invoiceNumber || "PDF"}
                        </a>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* PROFILE & COMPANY GST */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleProfileSave} className="lg:col-span-7 glass-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Profile &amp; Company Billing Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold">Full Name</span>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">City</span>
                <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">Company Name</span>
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">Company GSTIN (Optional)</span>
                <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} placeholder="07AABCU9603R1ZM" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
            </div>
            <button type="submit" className="rounded-xl bg-[#F28A1E] text-white font-bold px-5 py-2.5 text-sm">
              Save Changes
            </button>
          </form>

          <div className="lg:col-span-5 glass-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Phone OTP Verification (Dev Mock)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Status: <strong>{user.phoneVerified ? "Verified" : "Unverified"}</strong>
            </p>
            <div className="flex gap-2">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="flex-1 glass-input rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/auth/otp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "SEND", phone }),
                  });
                  const d = await res.json();
                  if (res.ok) {
                    setDevOtpHint(d.devOtp || null);
                    toast("OTP generated!", "success");
                  }
                }}
                className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold"
              >
                Send OTP
              </button>
            </div>
            {devOtpHint && <p className="text-xs font-mono text-[#F28A1E]">Dev OTP: {devOtpHint}</p>}
            <div className="flex gap-2">
              <input
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="6-digit OTP"
                className="flex-1 glass-input rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/auth/otp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "VERIFY", otp: otpInput }),
                  });
                  const d = await res.json();
                  if (res.ok) {
                    await refreshUser();
                    toast("Phone verified!", "success");
                  } else {
                    toast(d.error || "Invalid OTP", "error");
                  }
                }}
                className="rounded-xl bg-[#F28A1E] text-white px-3.5 py-2 text-xs font-bold"
              >
                Verify
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {tab === "notifications" && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Notifications</h2>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/notifications", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ markAll: true }),
                });
                refetchNotif();
              }}
              className="text-xs font-bold text-[#F28A1E]"
            >
              Mark all read
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className={`rounded-xl p-3.5 border border-[var(--glass-border)] ${n.isRead ? "opacity-70" : "bg-white/75 dark:bg-white/10"}`}>
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* PAYMENT MODAL */}
      {payingBooking && (
        <div className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card-strong max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Complete Booking Payment</h3>
              <button type="button" onClick={() => setPayingBooking(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 text-sm space-y-1">
              <p className="font-bold">{payingBooking.listing?.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">Code: {payingBooking.bookingCode}</p>
              <p className="text-xl font-extrabold text-[#F28A1E] pt-1">{formatINR(payingBooking.totalAmount)}</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={useMockPay} onChange={(e) => setUseMockPay(e.target.checked)} />
              Use Mock Payment Gateway Fallback (no Razorpay keys required)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={payLoading}
                onClick={() => handlePayment(false)}
                className="rounded-xl bg-[#1F6B4F] text-white py-2.5 text-xs font-bold"
              >
                {payLoading ? "Processing..." : "Pay & Confirm"}
              </button>
              <button
                type="button"
                disabled={payLoading}
                onClick={() => handlePayment(true)}
                className="rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-300 py-2.5 text-xs font-bold"
              >
                Simulate Failure
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESCHEDULE MODAL */}
      {rescheduleBooking && (
        <div className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleReschedule} className="glass-card-strong max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Reschedule Booking</h3>
              <button type="button" onClick={() => setRescheduleBooking(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="date"
              required
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              className="w-full glass-input rounded-xl px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-[#F28A1E] text-white py-2.5 text-xs font-bold">
              Confirm New Date
            </button>
          </form>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewBooking && (
        <div className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleReviewSubmit} className="glass-card-strong max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Review {reviewBooking.listing?.title}</h3>
              <button type="button" onClick={() => setReviewBooking(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Rating (1-5 Stars)</span>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full glass-input rounded-xl px-3 py-2 text-sm"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </label>
            <input
              placeholder="Review headline"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full glass-input rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              placeholder="Share how the space worked for your team..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full glass-input rounded-xl px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-[#F28A1E] text-white py-2.5 text-sm font-bold">
              Publish Review
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function BusinessDashboardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading dashboard...</div>}>
      <BusinessDashboardInner />
    </Suspense>
  );
}
