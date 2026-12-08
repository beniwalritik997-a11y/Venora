"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Compass, Layers } from "lucide-react";
import { FUNDING_STAGES, ROADMAP_MILESTONES } from "@/lib/constants";

export default function RoadmapPage() {
  const [selectedId, setSelectedId] = useState<string>(ROADMAP_MILESTONES[0].id);
  const current = ROADMAP_MILESTONES.find((m) => m.id === selectedId) || ROADMAP_MILESTONES[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-12">
      <div className="glass-card-strong p-8 sm:p-10 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">Execution &amp; Growth Plan</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold">Venora Interactive Roadmap</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl">
          Transparent milestone progression from our Delhi NCR MVP through pilot validation and funding readiness.
        </p>
      </div>

      {/* Interactive Milestone Stepper */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          {ROADMAP_MILESTONES.map((m) => {
            const active = m.id === selectedId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`w-full text-left glass-card p-4 transition border-2 flex items-center justify-between gap-3 ${
                  active ? "border-[#F28A1E] shadow-lg" : "border-transparent hover:border-[var(--glass-border)]"
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-[#F28A1E] block">{m.stage}</span>
                  <span className="text-xs text-[var(--text-secondary)] line-clamp-1">{m.summary}</span>
                </div>
                <span className="text-[10px] uppercase font-bold rounded-full px-2.5 py-1 bg-[#123D2F]/10 dark:bg-white/10 shrink-0">
                  {m.status === "IN_PROGRESS" ? "Active" : "Planned"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 glass-card-strong p-7 sm:p-9 space-y-5">
          <div className="flex items-center gap-2 text-[#F28A1E]">
            <Compass className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Selected Milestone</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold">{current.stage}</h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">{current.summary}</p>
          <div className="space-y-2.5 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider">Key Deliverables</h3>
            {current.deliverables.map((d) => (
              <div
                key={d}
                className="rounded-xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3.5 flex items-center gap-2.5 text-sm font-medium"
              >
                <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0" />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Funding Journey (Explicitly labelled proposed, not secured) */}
      <section className="glass-card p-7 sm:p-9 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#F28A1E]" />
              Proposed Funding Journey
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Strategic capital stages aligned with milestone proof points.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 px-3.5 py-1.5 text-xs font-bold">
            <AlertCircle className="h-3.5 w-3.5" />
            Proposed future stages, not funding secured
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {FUNDING_STAGES.map((f, idx) => (
            <div key={f.stage} className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 space-y-2">
              <span className="text-[11px] font-bold text-[#F28A1E]">Stage 0{idx + 1}</span>
              <h3 className="font-extrabold text-base">{f.stage}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{f.focus}</p>
              <p className="text-[10px] italic text-amber-700 dark:text-amber-300 pt-1">{f.label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
