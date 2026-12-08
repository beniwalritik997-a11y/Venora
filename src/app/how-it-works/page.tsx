"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Building2, CheckCircle2, FileCheck2, MessageSquare, Search, ShieldCheck, Wallet } from "lucide-react";

const BUSINESS_STEPS = [
  {
    title: "Search Delhi NCR by Need",
    desc: "Filter verified offices, shops, kiosks, studios, and warehouses by area, budget, duration, and date window.",
    icon: Search,
  },
  {
    title: "Enquire or Request Booking",
    desc: "See the live price breakdown (rental + 6% service fee + 18% GST) and send a booking request or message the host.",
    icon: MessageSquare,
  },
  {
    title: "Host Review & Instant Payment",
    desc: "Once approved (or after accepting a custom counter-offer), pay securely and download your GST invoice PDF.",
    icon: Wallet,
  },
  {
    title: "Move In & Review",
    desc: "Use your space seamlessly for hours, days, weeks, or months, and publish a verified stay review afterward.",
    icon: CheckCircle2,
  },
];

const OWNER_STEPS = [
  {
    title: "Submit Space via 8-Step Wizard",
    desc: "Pin your location on OpenStreetMap, upload compressed photos, set hourly/daily/monthly pricing, and add rules.",
    icon: Building2,
  },
  {
    title: "5-Point Verification Check",
    desc: "Upload ownership/sublet NOC & KYC documents. Our Ops team inspects and awards the Venora Verified badge.",
    icon: ShieldCheck,
  },
  {
    title: "Control Every Request",
    desc: "Approve, reject, or send a custom counter-offer price. Block maintenance or private dates anytime on your calendar.",
    icon: FileCheck2,
  },
  {
    title: "Automated Payout Ledger",
    desc: "Track earnings, platform fees, and settled bank/UPI payouts transparently from your Host Hub.",
    icon: Wallet,
  },
];

export default function HowItWorksPage() {
  const [mode, setMode] = useState<"business" | "owner">("business");
  const [activeStep, setActiveStep] = useState(0);
  const steps = mode === "business" ? BUSINESS_STEPS : OWNER_STEPS;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-10">
      <div className="glass-card-strong p-8 sm:p-10 text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">Find · Book · Grow</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold">How Venora Works</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl mx-auto">
          Dual workflows built to remove brokerage friction for seekers and turn idle commercial space into yield for hosts.
        </p>

        <div className="inline-flex rounded-2xl p-1.5 glass-card mt-4">
          <button
            type="button"
            onClick={() => {
              setMode("business");
              setActiveStep(0);
            }}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${
              mode === "business" ? "bg-[#123D2F] text-[#FBF6EA]" : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            For Businesses (Seekers)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("owner");
              setActiveStep(0);
            }}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${
              mode === "owner" ? "bg-[#F28A1E] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            For Property Owners (Hosts)
          </button>
        </div>
      </div>

      {/* Animated Stepper */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = activeStep === idx;
          return (
            <motion.button
              key={s.title}
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setActiveStep(idx)}
              className={`text-left glass-card p-6 space-y-3 transition border-2 ${
                isActive ? "border-[#F28A1E] shadow-xl" : "border-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#F28A1E]">STEP 0{idx + 1}</span>
                <Icon className="h-5 w-5 text-[#1F6B4F] dark:text-[#F28A1E]" />
              </div>
              <h2 className="text-lg font-extrabold">{s.title}</h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">{s.desc}</p>
            </motion.button>
          );
        })}
      </div>

      <div className="glass-card p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-extrabold">
            {mode === "business" ? "Ready to explore Delhi NCR spaces?" : "Have vacant commercial square footage?"}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            {mode === "business"
              ? "Browse 40 seeded pilot spaces with instant live pricing."
              : "Create a host account and launch your first listing in minutes."}
          </p>
        </div>
        <Link
          href={mode === "business" ? "/explore" : "/signup?role=OWNER"}
          className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold px-6 py-3 text-sm transition"
        >
          {mode === "business" ? "Explore Spaces" : "Start Listing"}
        </Link>
      </div>
    </div>
  );
}
