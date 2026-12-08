import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";

export const metadata = {
  title: "Pricing & Fees",
  description: "Transparent pilot service fees and optional owner visibility tiers at VENORA.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-10">
      <div className="glass-card-strong p-8 sm:p-10 text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 px-3.5 py-1 text-xs font-bold">
          <Info className="h-3.5 w-3.5" /> Delhi NCR Pilot Pricing (Revenue Hypotheses — Subject to Pilot Validation)
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold">Transparent Fees, Zero Broker Surprises</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl mx-auto">
          Venora replaces opaque multi-month brokerage commissions with a straightforward booking fee and optional owner visibility upgrades.
        </p>
      </div>

      {/* Transaction Fee Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-7 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1F6B4F] dark:text-[#F28A1E]">
            For Business Seekers
          </span>
          <h2 className="text-2xl font-extrabold">6% Service Fee + 18% GST</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Calculated transparently in real time on every listing page before you send a booking request. Covers platform support, verified host checks, digital invoice generation, and payment protection.
          </p>
        </div>

        <div className="glass-card p-7 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">
            For Property Owners (Hosts)
          </span>
          <h2 className="text-2xl font-extrabold">Free to List · 4% Host Commission</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Listing your space and undergoing Venora&apos;s 5-point verification costs ₹0 during the Delhi NCR pilot. A 4% commission hypothesis applies only when a paid booking is confirmed.
          </p>
        </div>
      </div>

      {/* Optional Paid Visibility Tiers */}
      <div className="space-y-4">
        <h2 className="text-2xl font-extrabold text-center">Optional Owner Visibility Tiers (Pilot Pricing)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              tier: "Standard",
              price: "₹0 / month",
              badge: "Default",
              features: ["Verified badge after Ops check", "Full search & map placement", "Real-time enquiries & booking calendar"],
            },
            {
              tier: "Featured",
              price: "₹1,499 / month (Pilot)",
              badge: "Recommended",
              highlight: true,
              features: ["Everything in Standard", "Priority placement in Explore results", "Featured badge on category feeds"],
            },
            {
              tier: "Spotlight",
              price: "₹3,499 / month (Pilot)",
              badge: "High Visibility",
              features: ["Everything in Featured", "Home carousel & NCR pilot newsletter spot", "Dedicated onboarding assistance from Ops"],
            },
          ].map((plan) => (
            <div
              key={plan.tier}
              className={`glass-card p-7 flex flex-col justify-between space-y-6 ${
                plan.highlight ? "border-2 border-[#F28A1E] shadow-xl" : ""
              }`}
            >
              <div className="space-y-3">
                <span className="inline-block rounded-full bg-[#123D2F]/10 dark:bg-white/10 px-3 py-1 text-xs font-bold">
                  {plan.badge}
                </span>
                <h3 className="text-2xl font-extrabold">{plan.tier}</h3>
                <p className="text-xl font-extrabold text-[#F28A1E]">{plan.price}</p>
                <ul className="space-y-2.5 pt-2 text-sm text-[var(--text-secondary)]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/signup?role=OWNER"
                className={`block text-center rounded-xl py-3 text-sm font-bold transition ${
                  plan.highlight ? "bg-[#F28A1E] text-white" : "bg-[#123D2F] text-[#FBF6EA]"
                }`}
              >
                Choose {plan.tier}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
