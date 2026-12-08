"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";
import { useAuth, useToast } from "@/components/providers";

export function MessagesPanel({ initialEnquiryId }: { initialEnquiryId?: string | null }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(initialEnquiryId || null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const { data, refetch } = useQuery({
    queryKey: ["enquiries-list", user?.id],
    enabled: Boolean(user),
    refetchInterval: 4000,
    queryFn: async () => {
      const res = await fetch("/api/enquiries");
      return res.json();
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const threads: any[] = useMemo(() => data?.enquiries || [], [data?.enquiries]);

  useEffect(() => {
    if (!selectedId && threads.length > 0) {
      setSelectedId(threads[0].id);
    }
  }, [threads, selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !reply.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId: activeThread.id, body: reply }),
      });
      if (res.ok) {
        setReply("");
        await refetch();
      } else {
        toast("Failed to send message", "error");
      }
    } finally {
      setSending(false);
    }
  };

  if (threads.length === 0) {
    return (
      <div className="glass-card p-8 text-center space-y-2">
        <MessageSquare className="h-8 w-8 text-[#F28A1E] mx-auto" />
        <p className="font-bold">No enquiry conversations yet</p>
        <p className="text-xs text-[var(--text-secondary)]">
          Enquiries from listing pages appear here with real-time updates.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
      <div className="md:col-span-4 border-r border-[var(--glass-border)] divide-y divide-[var(--glass-border)] max-h-[480px] overflow-y-auto">
        {threads.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedId(t.id)}
            className={`w-full text-left p-4 transition ${
              activeThread?.id === t.id ? "bg-[#123D2F]/10 dark:bg-white/10" : "hover:bg-black/5 dark:hover:bg-white/5"
            }`}
          >
            <p className="font-bold text-sm line-clamp-1">{t.listing?.title}</p>
            <p className="text-xs text-[#F28A1E] font-semibold line-clamp-1">{t.subject}</p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1">
              {t.businessUser?.profile?.fullName || "Seeker"} &harr; {t.listing?.owner?.profile?.fullName || "Host"}
            </p>
          </button>
        ))}
      </div>

      <div className="md:col-span-8 flex flex-col justify-between">
        {activeThread && (
          <>
            <div className="p-4 border-b border-[var(--glass-border)]">
              <h3 className="font-extrabold text-sm">{activeThread.listing?.title}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{activeThread.subject}</p>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto flex-1 max-h-[340px]">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {(activeThread.messages || []).map((m: any) => {
                const mine = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-[var(--text-secondary)] mb-0.5">
                      {m.sender?.profile?.fullName || "User"}
                    </span>
                    <div
                      className={`rounded-2xl px-3.5 py-2 text-xs sm:text-sm max-w-[82%] ${
                        mine ? "bg-[#F28A1E] text-white" : "bg-white/75 dark:bg-white/10 border border-[var(--glass-border)]"
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-[var(--glass-border)] flex gap-2">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 glass-input rounded-xl px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sending}
                className="rounded-xl bg-[#123D2F] text-white px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
