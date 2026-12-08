"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageSquare, Send, Ticket } from "lucide-react";
import { useAuth, useToast } from "@/components/providers";

export default function ContactPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(user?.profile?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [category, setCategory] = useState("GENERAL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const { data: ticketData, refetch } = useQuery({
    queryKey: ["my-tickets", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const res = await fetch("/api/admin/tickets");
      return res.json();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || user?.profile?.fullName || "Guest User",
          email: email || user?.email,
          category,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not submit ticket", "error");
        return;
      }
      setCreatedCode(data.ticket.ticketCode);
      setSubject("");
      setMessage("");
      toast(`Ticket ${data.ticket.ticketCode} submitted!`, "success");
      if (user) refetch();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-8">
      <div className="glass-card-strong p-8 space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">Venora Support Desk</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold">Contact &amp; Issue Resolution</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Submit a general enquiry, booking issue, verification question, or billing ticket directly to COO Nancy&apos;s ops queue.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 glass-card p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#F28A1E]" /> Raise a Support Ticket
          </h2>

          {createdCode && (
            <div className="rounded-2xl bg-[#1F6B4F]/15 border border-[#1F6B4F]/30 p-4 text-sm font-semibold">
              Ticket <strong>{createdCode}</strong> logged! Confirmation email dispatched (check dev console if SMTP is unconfigured).
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Your Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.in"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="GENERAL">General Question</option>
              <option value="BOOKING_ISSUE">Booking Issue</option>
              <option value="LISTING_HELP">Owner Listing Help</option>
              <option value="BILLING">Billing &amp; GST Invoice</option>
              <option value="TRUST_SAFETY">Trust &amp; Safety</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold">Subject</span>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your request"
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold">Message</span>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share booking code, listing name, or details..."
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold px-6 py-3 text-sm inline-flex items-center gap-2 transition"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="glass-card p-6 space-y-3">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#F28A1E]" /> Direct Pilot Channels
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Ops &amp; Onboarding (Delhi NCR): <strong>ops@venora.in</strong>
            </p>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Pilot Hours: Mon–Sat, 9:00 AM – 8:00 PM IST
            </p>
          </div>

          {user && ticketData?.tickets && (
            <div className="glass-card p-6 space-y-3">
              <h3 className="font-extrabold text-lg flex items-center gap-2">
                <Ticket className="h-5 w-5 text-[#1F6B4F] dark:text-[#F28A1E]" /> Your Recent Tickets
              </h3>
              {ticketData.tickets.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No tickets raised yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {ticketData.tickets.map((tkt: any) => (
                    <div key={tkt.id} className="rounded-xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3 text-xs space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>{tkt.ticketCode}</span>
                        <span className="text-[#F28A1E]">{tkt.status}</span>
                      </div>
                      <p className="font-semibold">{tkt.subject}</p>
                      {tkt.messages?.length > 1 && (
                        <p className="text-[var(--text-secondary)]">
                          Latest reply: {tkt.messages[tkt.messages.length - 1].body}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
