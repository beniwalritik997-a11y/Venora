"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Building2,
  Download,
  FileText,
  Flag,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth, useToast } from "@/components/providers";
import { VERIFICATION_CHECKLIST_ITEMS } from "@/lib/constants";
import { csvEscape, formatINR } from "@/lib/utils";

const ADMIN_TABS = [
  { id: "overview", label: "Analytics & Runway", icon: BarChart3 },
  { id: "verification", label: "Verification Queue", icon: ShieldCheck },
  { id: "listings", label: "Listings", icon: Building2 },
  { id: "bookings", label: "Bookings", icon: Activity },
  { id: "users", label: "Users", icon: Users },
  { id: "tickets", label: "Tickets", icon: Ticket },
  { id: "reports", label: "Reports", icon: Flag },
  { id: "cms", label: "Blog & FAQ CMS", icon: FileText },
  { id: "settings", label: "Settings & Audit", icon: Settings },
] as const;

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [headers.join(","), ...rows.map((r) => r.map(csvEscape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AdminPanelInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState(params.get("tab") || "overview");

  // Runway / platform settings state
  const [feePct, setFeePct] = useState("6");
  const [ownerCommPct, setOwnerCommPct] = useState("4");
  const [gstPct, setGstPct] = useState("18");
  const [cacInr, setCacInr] = useState("1250");
  const [burnInr, setBurnInr] = useState("185000");
  const [reserveInr, setReserveInr] = useState("2400000");

  // Verification checklist state per request
  const [checklists, setChecklists] = useState<Record<string, Record<string, boolean>>>({});
  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});

  // Ticket reply state
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  // CMS forms
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCategory, setBlogCategory] = useState("Market Insights");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/dashboard/admin");
    else if (!loading && user && user.role !== "ADMIN") router.replace("/");
  }, [user, loading, router]);

  const isAdmin = user?.role === "ADMIN";

  const { data: overviewData, refetch: refetchOverview } = useQuery({
    queryKey: ["admin-overview"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/overview")).json(),
  });

  const { data: verifData, refetch: refetchVerif } = useQuery({
    queryKey: ["admin-verifications"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/verifications")).json(),
  });

  const { data: listingsData, refetch: refetchListings } = useQuery({
    queryKey: ["admin-listings"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/listings?includeAll=true&limit=50")).json(),
  });

  const { data: bookingsData } = useQuery({
    queryKey: ["admin-bookings"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/bookings?scope=admin")).json(),
  });

  const { data: usersData, refetch: refetchUsers } = useQuery({
    queryKey: ["admin-users"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/users")).json(),
  });

  const { data: ticketsData, refetch: refetchTickets } = useQuery({
    queryKey: ["admin-tickets"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/tickets")).json(),
  });

  const { data: reportsData, refetch: refetchReports } = useQuery({
    queryKey: ["admin-reports"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/reports")).json(),
  });

  const { data: cmsData, refetch: refetchCms } = useQuery({
    queryKey: ["admin-cms"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/content")).json(),
  });

  const { data: auditData } = useQuery({
    queryKey: ["admin-audit"],
    enabled: isAdmin,
    queryFn: async () => (await fetch("/api/admin/audit")).json(),
  });

  useEffect(() => {
    if (overviewData?.settings) {
      const s = overviewData.settings;
      if (s.service_fee_percent) setFeePct(s.service_fee_percent);
      if (s.owner_commission_percent) setOwnerCommPct(s.owner_commission_percent);
      if (s.gst_percent) setGstPct(s.gst_percent);
      if (s.estimated_cac_inr) setCacInr(s.estimated_cac_inr);
      if (s.monthly_burn_inr) setBurnInr(s.monthly_burn_inr);
      if (s.cash_reserve_inr) setReserveInr(s.cash_reserve_inr);
    }
  }, [overviewData?.settings]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: {
          service_fee_percent: feePct,
          owner_commission_percent: ownerCommPct,
          gst_percent: gstPct,
          estimated_cac_inr: cacInr,
          monthly_burn_inr: burnInr,
          cash_reserve_inr: reserveInr,
        },
      }),
    });
    if (res.ok) {
      toast("Platform & Runway inputs updated!", "success");
      refetchOverview();
    }
  };

  if (loading || !isAdmin) {
    return <div className="mx-auto max-w-7xl p-10"><div className="glass-card h-80 animate-pulse" /></div>;
  }

  const kpis = overviewData?.kpis || {};
  const byCity: Array<{ name: string; count: number }> = overviewData?.charts?.byCity || [];
  const byType: Array<{ name: string; count: number }> = overviewData?.charts?.byType || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const verifications: any[] = verifData?.requests || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allListings: any[] = listingsData?.listings || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allBookings: any[] = bookingsData?.bookings || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allUsers: any[] = usersData?.users || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tickets: any[] = ticketsData?.tickets || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reports: any[] = reportsData?.reports || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blogs: any[] = cmsData?.blogs || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const faqs: any[] = cmsData?.faqs || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditLogs: any[] = auditData?.logs || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-6">
      <div className="glass-card-strong p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">Venora Internal Ops</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Admin Control &amp; Verification Panel</h1>
        </div>
        <span className="rounded-full bg-[#123D2F] text-[#FBF6EA] px-4 py-1.5 text-xs font-bold">
          Signed in as {user?.email}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {ADMIN_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 transition ${
                tab === t.id ? "bg-[#123D2F] text-white" : "glass-card hover:border-[#F28A1E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW ANALYTICS */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Verified Listings", val: `${kpis.verifiedListings ?? 0} / ${kpis.totalListings ?? 0}` },
              { label: "Qualified Leads (Enquiries)", val: kpis.qualifiedLeads ?? 0 },
              { label: "Booking Requests", val: kpis.bookingRequests ?? 0 },
              { label: "Completed Bookings", val: kpis.completedBookings ?? 0 },
              { label: "Repeat Use Rate", val: `${kpis.repeatUsePct ?? 0}%` },
              { label: "Est. Acquisition Cost (CAC)", val: formatINR(kpis.acquisitionCostInr ?? 0) },
              { label: "Pilot GMV (Demo + Live)", val: formatINR(kpis.gmvInr ?? 0) },
              { label: "Runway (Cash / Burn)", val: `${kpis.runwayMonths ?? 0} months` },
            ].map((item) => (
              <div key={item.label} className="glass-card p-5">
                <span className="text-xs text-[var(--text-secondary)]">{item.label}</span>
                <p className="text-2xl font-extrabold mt-1">{item.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-3">
              <h2 className="font-extrabold text-base">Supply Distribution by NCR City</h2>
              {byCity.map((c) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{c.name}</span>
                    <span>{c.count} listings</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#1F6B4F] rounded-full"
                      style={{ width: `${Math.min(100, (c.count / Math.max(1, kpis.totalListings)) * 100 * 2.5)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="glass-card p-6 space-y-3">
              <h2 className="font-extrabold text-base">Supply by Commercial Category</h2>
              {byType.map((t) => (
                <div key={t.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{t.name}</span>
                    <span>{t.count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#F28A1E] rounded-full"
                      style={{ width: `${Math.min(100, (t.count / Math.max(1, kpis.totalListings)) * 100 * 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Editable Runway & CAC Inputs */}
          <form onSubmit={saveSettings} className="glass-card p-6 space-y-4">
            <h2 className="font-extrabold text-base">Editable Unit Economics &amp; Cash Runway Inputs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold">Cash Reserve (INR)</span>
                <input value={reserveInr} onChange={(e) => setReserveInr(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">Monthly Burn (INR)</span>
                <input value={burnInr} onChange={(e) => setBurnInr(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">Acquisition Cost / CAC (INR)</span>
                <input value={cacInr} onChange={(e) => setCacInr(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
            </div>
            <button type="submit" className="rounded-xl bg-[#F28A1E] text-white px-5 py-2 text-xs font-bold">
              Recalculate &amp; Save KPIs
            </button>
          </form>
        </div>
      )}

      {/* VERIFICATION QUEUE */}
      {tab === "verification" && (
        <div className="space-y-4">
          {verifications.map((vr) => {
            const parsedDefault = JSON.parse(vr.checklistJson || "{}");
            const activeChecklist = checklists[vr.id] || parsedDefault;

            const submitDecision = async (decision: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED") => {
              const res = await fetch("/api/admin/verifications", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  requestId: vr.id,
                  decision,
                  checklist: activeChecklist,
                  notes: verifyNotes[vr.id] || "",
                }),
              });
              if (res.ok) {
                toast(`Verification marked ${decision}`, "success");
                refetchVerif();
                refetchOverview();
              } else {
                toast("Failed to update verification", "error");
              }
            };

            return (
              <div key={vr.id} className="glass-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-lg">{vr.listing?.title}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Owner: {vr.owner?.profile?.fullName || vr.owner?.email} · {vr.listing?.city}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#123D2F] text-white px-3 py-1 text-xs font-bold">{vr.status}</span>
                </div>

                {/* Documents */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(vr.documents || []).map((doc: any) => (
                    <a
                      key={doc.id}
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-white/60 dark:bg-white/10 border border-[var(--glass-border)] px-3 py-1.5 font-semibold hover:border-[#F28A1E]"
                    >
                      {doc.docType}: {doc.fileName}
                    </a>
                  ))}
                </div>

                {/* 5-point checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {VERIFICATION_CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(activeChecklist[item.key]);
                    return (
                      <label key={item.key} className="flex items-center gap-2 text-xs rounded-xl bg-white/50 dark:bg-white/5 p-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setChecklists((prev) => ({
                              ...prev,
                              [vr.id]: { ...activeChecklist, [item.key]: e.target.checked },
                            }))
                          }
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    placeholder="Reviewer notes for owner..."
                    value={verifyNotes[vr.id] ?? vr.reviewerNotes ?? ""}
                    onChange={(e) => setVerifyNotes((prev) => ({ ...prev, [vr.id]: e.target.value }))}
                    className="flex-1 glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => submitDecision("APPROVED")} className="rounded-xl bg-[#1F6B4F] text-white px-4 py-2 text-xs font-bold">
                      Approve &amp; Verify
                    </button>
                    <button type="button" onClick={() => submitDecision("CHANGES_REQUESTED")} className="rounded-xl bg-[#F28A1E] text-white px-4 py-2 text-xs font-bold">
                      Request Changes
                    </button>
                    <button type="button" onClick={() => submitDecision("REJECTED")} className="rounded-xl border border-rose-500/40 text-rose-600 px-4 py-2 text-xs font-bold">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LISTINGS MANAGEMENT */}
      {tab === "listings" && (
        <div className="glass-card p-6 space-y-4 overflow-x-auto">
          <div className="flex justify-between items-center">
            <h2 className="font-extrabold text-lg">All Listings ({allListings.length})</h2>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "venora-listings.csv",
                  ["Title", "City", "Area", "Type", "Monthly INR", "Status", "Verified"],
                  allListings.map((l) => [l.title, l.city, l.area, l.spaceType, l.monthlyPrice, l.status, l.isVerified])
                )
              }
              className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">City</th>
                <th className="py-2 pr-3">Monthly</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {allListings.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 font-bold">{l.title}</td>
                  <td className="py-2.5 pr-3">{l.city}</td>
                  <td className="py-2.5 pr-3">{formatINR(l.monthlyPrice)}</td>
                  <td className="py-2.5 pr-3">{l.status}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/listings/${l.slug}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: l.status === "ACTIVE" ? "PAUSED" : "ACTIVE" }),
                        });
                        refetchListings();
                      }}
                      className="text-xs font-bold text-[#F28A1E] underline"
                    >
                      Toggle Active/Pause
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BOOKINGS MANAGEMENT */}
      {tab === "bookings" && (
        <div className="glass-card p-6 space-y-4 overflow-x-auto">
          <div className="flex justify-between items-center">
            <h2 className="font-extrabold text-lg">All Bookings ({allBookings.length})</h2>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "venora-bookings.csv",
                  ["Code", "Listing", "Seeker", "Status", "Total INR"],
                  allBookings.map((b) => [b.bookingCode, b.listing?.title, b.businessUser?.email, b.status, b.totalAmount])
                )
              }
              className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Space</th>
                <th className="py-2 pr-3">Seeker</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {allBookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-3 font-mono font-bold">{b.bookingCode}</td>
                  <td className="py-2.5 pr-3">{b.listing?.title}</td>
                  <td className="py-2.5 pr-3">{b.businessUser?.email}</td>
                  <td className="py-2.5 pr-3 font-bold">{formatINR(b.totalAmount)}</td>
                  <td className="py-2.5">{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* USERS MANAGEMENT */}
      {tab === "users" && (
        <div className="glass-card p-6 space-y-4 overflow-x-auto">
          <div className="flex justify-between items-center">
            <h2 className="font-extrabold text-lg">Users ({allUsers.length})</h2>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "venora-users.csv",
                  ["Email", "Name", "Role", "Status"],
                  allUsers.map((u) => [u.email, u.profile?.fullName, u.role, u.status])
                )
              }
              className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {allUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-bold">{u.profile?.fullName || "—"}</td>
                  <td className="py-2.5 pr-3">{u.email}</td>
                  <td className="py-2.5 pr-3">{u.role}</td>
                  <td className="py-2.5 pr-3">{u.status}</td>
                  <td className="py-2.5">
                    {u.role !== "ADMIN" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const next = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
                          await fetch("/api/admin/users", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ userId: u.id, status: next }),
                          });
                          toast(`User ${next}`, "info");
                          refetchUsers();
                        }}
                        className="text-xs font-bold text-[#F28A1E] underline"
                      >
                        {u.status === "ACTIVE" ? "Suspend" : "Restore"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TICKETS */}
      {tab === "tickets" && (
        <div className="space-y-4">
          {tickets.map((tkt) => (
            <div key={tkt.id} className="glass-card p-5 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-mono text-xs font-bold text-[#F28A1E]">{tkt.ticketCode}</span>
                  <h3 className="font-extrabold text-base">{tkt.subject}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{tkt.name} ({tkt.email}) · {tkt.category}</p>
                </div>
                <select
                  value={tkt.status}
                  onChange={async (e) => {
                    await fetch("/api/admin/tickets", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ticketId: tkt.id, status: e.target.value }),
                    });
                    refetchTickets();
                  }}
                  className="glass-input rounded-xl px-3 py-1.5 text-xs font-bold"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
              <div className="space-y-1 text-xs bg-white/50 dark:bg-white/5 rounded-xl p-3">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {(tkt.messages || []).map((m: any) => (
                  <p key={m.id}><strong>{m.senderName}:</strong> {m.body}</p>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={ticketReplies[tkt.id] || ""}
                  onChange={(e) => setTicketReplies((p) => ({ ...p, [tkt.id]: e.target.value }))}
                  placeholder="Write ops reply..."
                  className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!ticketReplies[tkt.id]) return;
                    await fetch("/api/admin/tickets", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ticketId: tkt.id, replyBody: ticketReplies[tkt.id], status: "IN_PROGRESS" }),
                    });
                    setTicketReplies((p) => ({ ...p, [tkt.id]: "" }));
                    refetchTickets();
                  }}
                  className="rounded-xl bg-[#123D2F] text-white px-4 py-1.5 text-xs font-bold"
                >
                  Send Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {tab === "reports" && (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep.id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-extrabold text-sm">{rep.listing?.title} ({rep.listing?.city})</p>
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">{rep.reason}</p>
                <p className="text-xs text-[var(--text-secondary)]">{rep.details}</p>
              </div>
              <select
                value={rep.status}
                onChange={async (e) => {
                  await fetch("/api/admin/reports", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ reportId: rep.id, status: e.target.value }),
                  });
                  refetchReports();
                }}
                className="glass-input rounded-xl px-3 py-1.5 text-xs font-bold"
              >
                <option value="OPEN">OPEN</option>
                <option value="REVIEWED">REVIEWED</option>
                <option value="ACTION_TAKEN">ACTION_TAKEN</option>
                <option value="DISMISSED">DISMISSED</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* CMS (BLOG & FAQ) */}
      {tab === "cms" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/admin/content", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  kind: "BLOG",
                  title: blogTitle,
                  category: blogCategory,
                  excerpt: blogExcerpt,
                  content: blogContent,
                }),
              });
              if (res.ok) {
                toast("Blog post published!", "success");
                setBlogTitle("");
                setBlogExcerpt("");
                setBlogContent("");
                refetchCms();
              }
            }}
            className="glass-card p-6 space-y-3"
          >
            <h2 className="font-extrabold text-lg">Publish Blog Article</h2>
            <input required value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} placeholder="Article title" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <input required value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)} placeholder="Category" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <input required value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} placeholder="Short excerpt" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <textarea required rows={3} value={blogContent} onChange={(e) => setBlogContent(e.target.value)} placeholder="Article markdown/text..." className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-[#F28A1E] text-white px-4 py-2 text-xs font-bold">Publish Post</button>
            <div className="pt-3 space-y-1 text-xs">
              {blogs.map((b) => (
                <div key={b.id} className="flex justify-between">
                  <span className="font-semibold">{b.title}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/content?kind=BLOG&id=${b.id}`, { method: "DELETE" });
                      refetchCms();
                    }}
                    className="text-rose-500"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/admin/content", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ kind: "FAQ", question: faqQ, answer: faqA }),
              });
              if (res.ok) {
                toast("FAQ added!", "success");
                setFaqQ("");
                setFaqA("");
                refetchCms();
              }
            }}
            className="glass-card p-6 space-y-3"
          >
            <h2 className="font-extrabold text-lg">Add FAQ Entry</h2>
            <input required value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Question" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <textarea required rows={3} value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Answer" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-[#123D2F] text-white px-4 py-2 text-xs font-bold">Add FAQ</button>
            <div className="pt-3 space-y-1 text-xs">
              {faqs.map((f) => (
                <div key={f.id} className="flex justify-between gap-2">
                  <span className="line-clamp-1">{f.question}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/content?kind=FAQ&id=${f.id}`, { method: "DELETE" });
                      refetchCms();
                    }}
                    className="text-rose-500 shrink-0"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </form>
        </div>
      )}

      {/* SETTINGS & AUDIT LOG */}
      {tab === "settings" && (
        <div className="space-y-6">
          <form onSubmit={saveSettings} className="glass-card p-6 space-y-4">
            <h2 className="font-extrabold text-lg">Platform Fee &amp; Tax Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold">Seeker Service Fee (%)</span>
                <input value={feePct} onChange={(e) => setFeePct(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">Owner Commission (%)</span>
                <input value={ownerCommPct} onChange={(e) => setOwnerCommPct(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">GST (%)</span>
                <input value={gstPct} onChange={(e) => setGstPct(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
              </label>
            </div>
            <button type="submit" className="rounded-xl bg-[#F28A1E] text-white px-5 py-2 text-xs font-bold">
              Save Platform Settings
            </button>
          </form>

          <div className="glass-card p-6 space-y-3 overflow-x-auto">
            <div className="flex justify-between items-center">
              <h2 className="font-extrabold text-lg">Audit Log</h2>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "venora-audit-logs.csv",
                    ["Timestamp", "Actor", "Action", "Entity"],
                    auditLogs.map((a) => [a.createdAt, a.actorEmail, a.action, a.entity])
                  )
                }
                className="rounded-xl bg-[#123D2F] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" /> Export Audit CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--glass-border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border)]">
                {auditLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3">{new Date(log.createdAt).toLocaleString("en-IN")}</td>
                    <td className="py-2 pr-3">{log.actorEmail || "SYSTEM"}</td>
                    <td className="py-2 pr-3 font-bold">{log.action}</td>
                    <td className="py-2">{log.entity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPanelPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading Admin Panel...</div>}>
      <AdminPanelInner />
    </Suspense>
  );
}
