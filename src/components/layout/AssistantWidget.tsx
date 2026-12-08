"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X, ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface MatchItem {
  id: string;
  slug: string;
  title: string;
  city: string;
  area: string;
  monthlyPrice: number;
  dailyPrice?: number | null;
  capacity: number;
}

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  searchUrl?: string;
  matches?: MatchItem[];
}

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Hi! Tell me what space you need in Delhi NCR — e.g. \"10-seat office in Gurugram under 80k\" — or ask about verification & cancellations.",
    },
  ]);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Here is what I found for you:",
          searchUrl: data.searchUrl,
          matches: data.matches,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        { role: "assistant", text: "Unable to reach Venora Concierge right now. Try Explore filters directly." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[70]">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Venora AI Space Assistant"
          className="group flex items-center gap-2.5 rounded-full bg-[#123D2F] text-[#FBF6EA] pl-4 pr-5 py-3 shadow-2xl border border-white/20 hover:bg-[#1F6B4F] transition"
        >
          <span className="h-8 w-8 rounded-full bg-[#F28A1E] text-white flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold">Space AI</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] glass-card-strong shadow-2xl overflow-hidden flex flex-col max-h-[540px]">
          <div className="bg-[#123D2F] text-[#FBF6EA] px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#F28A1E]" />
              <div>
                <p className="text-sm font-bold leading-tight">Venora Space Concierge</p>
                <p className="text-[11px] text-[#DDE8DF]">Natural-language search &amp; FAQ</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1 rounded-lg hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto flex-1 max-h-[360px]">
            {turns.map((turn, idx) => (
              <div key={idx} className={`flex flex-col ${turn.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[88%] ${
                    turn.role === "user"
                      ? "bg-[#F28A1E] text-white"
                      : "bg-white/75 dark:bg-white/10 border border-[var(--glass-border)]"
                  }`}
                >
                  {turn.text}
                </div>
                {turn.matches && turn.matches.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {turn.matches.map((m) => (
                      <Link
                        key={m.id}
                        href={`/listings/${m.slug}`}
                        className="block rounded-xl bg-white/80 dark:bg-white/10 border border-[var(--glass-border)] p-2.5 hover:border-[#F28A1E] transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold line-clamp-1">{m.title}</span>
                          <span className="text-xs font-bold text-[#F28A1E] shrink-0">
                            {formatINR(m.monthlyPrice)}/mo
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {m.area}, {m.city} · {m.capacity} seats
                        </p>
                      </Link>
                    ))}
                    {turn.searchUrl && (
                      <Link
                        href={turn.searchUrl}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F6B4F] dark:text-[#F28A1E] pt-1"
                      >
                        Apply filters in Explore <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-[var(--text-secondary)] px-1">Searching NCR spaces...</p>}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {[
              "10-seat office in Gurugram under 80k",
              "Retail shop in Delhi",
              "How does verification work?",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuery(chip)}
                className="text-[11px] rounded-full px-2.5 py-1 border border-[var(--glass-border)] hover:border-[#F28A1E] transition"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-2.5 border-t border-[var(--glass-border)] flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. 10-seat office in Noida..."
              className="flex-1 glass-input rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send query"
              className="rounded-xl bg-[#F28A1E] text-white px-3 py-2 hover:bg-[#dc7912] transition disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
