import { FOUNDING_TEAM } from "@/lib/constants";
import { ShieldCheck, Target } from "lucide-react";

export const metadata = {
  title: "About & Founding Team",
  description: "Meet Hardik, Ritik, Nancy, and Khushi — the team building VENORA for flexible commercial spaces in Delhi NCR.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 space-y-12">
      <section className="glass-card-strong p-8 sm:p-12 space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">Our Story &amp; Mission</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
          Making Commercial Space Flexible, Verified &amp; Accessible
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
          Businesses across Delhi NCR waste weeks navigating fragmented brokers, heavy deposits, and multi-year lock-in leases—while quality offices, studios, and storefronts sit empty between tenants. VENORA is building the trusted, verification-first marketplace where businesses Find, Book, and Grow on flexible terms.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <div className="glass-card p-5 flex items-start gap-3">
            <Target className="h-6 w-6 text-[#F28A1E] shrink-0" />
            <div>
              <h2 className="font-bold">Delhi NCR First</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Focused pilot density across Delhi, Gurugram, Noida, Faridabad, Ghaziabad, and Sonipat before national expansion.
              </p>
            </div>
          </div>
          <div className="glass-card p-5 flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0" />
            <div>
              <h2 className="font-bold">Verification Before Growth</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Every listing passes ownership, KYC, safety, photo, and transparent pricing checks—never fabricated stats or claims.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold">Founding Leadership (C-Suite)</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Four builders owning strategy, technology, operations, and growth.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FOUNDING_TEAM.map((member) => (
            <div key={member.name} className="glass-card p-6 sm:p-7 flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-[#123D2F] text-[#FBF6EA] font-extrabold text-lg flex items-center justify-center border border-white/20 shadow-md">
                  {member.initials}
                </div>
                <div>
                  <h3 className="text-xl font-extrabold">{member.name}</h3>
                  <p className="text-xs font-bold text-[#F28A1E]">{member.role}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{member.focus}</p>
                </div>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
