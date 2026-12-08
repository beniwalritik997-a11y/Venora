import Link from "next/link";
import { CalendarCheck2, CheckCircle2, ShieldCheck, TrendingUp, Wallet } from "lucide-react";

export const metadata = {
  title: "For Property Owners",
  description: "Turn idle commercial space across Delhi NCR into verified flexible bookings.",
};

export default function ForOwnersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-12">
      <section className="glass-card-strong p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-block rounded-full bg-[#F28A1E]/15 text-[#b85f06] dark:text-[#F9E3D3] px-3.5 py-1 text-xs font-bold">
            For Landlords, Coworking Operators &amp; Retail Hosts
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
            Monetize Vacant Hours &amp; Between-Tenant Months
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Whether you own a Connaught Place suite, a Gurugram retail storefront, a Noida studio, or a Sonipat warehouse, Venora connects you with verified SMEs and D2C brands without losing control over who books.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/signup?role=OWNER"
              className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold px-6 py-3 text-sm transition"
            >
              Start Listing Your Space
            </Link>
            <Link
              href="/pricing"
              className="rounded-xl glass-card px-6 py-3 text-sm font-bold hover:border-[#F28A1E] transition"
            >
              View Pilot Pricing
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          {[
            { icon: ShieldCheck, title: "Verified Seekers & KYC", desc: "Review team size, purpose, and GST company details before approving." },
            { icon: CalendarCheck2, title: "Your Calendar, Your Rules", desc: "Set minimum durations, block custom dates, or counter-offer pricing." },
            { icon: Wallet, title: "Pilot Commission Hypothesis", desc: "Free to list during pilot; modest 4% host commission on completed bookings." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="glass-card p-4 flex items-start gap-3">
                <span className="h-10 w-10 rounded-xl bg-[#123D2F] text-[#F28A1E] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-bold text-sm">{item.title}</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-card p-8 space-y-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[#F28A1E]" />
          <h2 className="text-2xl font-extrabold">What You Get in the Host Hub</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {[
            "8-step guided listing wizard with OpenStreetMap pin picker",
            "Drag-and-drop compressed photo gallery & reordering",
            "Approval, rejection & counter-offer workflow",
            "Live occupancy & views tracker",
            "Direct real-time chat with business seekers",
            "Optional Featured & Spotlight visibility tiers",
          ].map((feat) => (
            <div key={feat} className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-4 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0 mt-0.5" />
              <span>{feat}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
