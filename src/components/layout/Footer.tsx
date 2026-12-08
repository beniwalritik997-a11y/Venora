import Link from "next/link";
import { Building2, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--glass-border)] bg-[#123D2F] text-[#FBF6EA]">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
                <Building2 className="h-5 w-5 text-[#F28A1E]" />
              </span>
              <div>
                <span className="font-extrabold text-lg tracking-tight">VENORA</span>
                <p className="text-[11px] uppercase tracking-widest text-[#DDE8DF]">Find · Book · Grow</p>
              </div>
            </div>
            <p className="text-sm text-[#DDE8DF]/90 leading-relaxed">
              Flexible commercial space, made simpler. Pilot marketplace serving Delhi, Gurugram, Noida, Faridabad, Ghaziabad & Sonipat.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-[#F9E3D3]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F28A1E]" />
              5-Point Space Verification Protocol
            </div>
          </div>

          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#F9E3D3] mb-3">Marketplace</h3>
            <ul className="space-y-2 text-sm text-[#DDE8DF]/90">
              <li><Link href="/explore" className="hover:text-[#F28A1E] transition">Explore Delhi NCR</Link></li>
              <li><Link href="/explore?spaceType=OFFICE" className="hover:text-[#F28A1E] transition">Private Offices</Link></li>
              <li><Link href="/explore?spaceType=SHOP" className="hover:text-[#F28A1E] transition">Retail Shops & Kiosks</Link></li>
              <li><Link href="/explore?spaceType=STUDIO" className="hover:text-[#F28A1E] transition">Studios & Pop-ups</Link></li>
              <li><Link href="/compare" className="hover:text-[#F28A1E] transition">Compare Spaces</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#F9E3D3] mb-3">Company</h3>
            <ul className="space-y-2 text-sm text-[#DDE8DF]/90">
              <li><Link href="/how-it-works" className="hover:text-[#F28A1E] transition">How It Works</Link></li>
              <li><Link href="/for-owners" className="hover:text-[#F28A1E] transition">List Your Space</Link></li>
              <li><Link href="/pricing" className="hover:text-[#F28A1E] transition">Pilot Pricing & Fees</Link></li>
              <li><Link href="/about" className="hover:text-[#F28A1E] transition">About & Team</Link></li>
              <li><Link href="/roadmap" className="hover:text-[#F28A1E] transition">Roadmap & Funding Plan</Link></li>
              <li><Link href="/blog" className="hover:text-[#F28A1E] transition">Resources & Blog</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#F9E3D3] mb-3">Trust & Support</h3>
            <ul className="space-y-2 text-sm text-[#DDE8DF]/90">
              <li><Link href="/contact" className="hover:text-[#F28A1E] transition">Contact & Support</Link></li>
              <li><Link href="/legal/guidelines" className="hover:text-[#F28A1E] transition">Listing Guidelines</Link></li>
              <li><Link href="/legal/refund" className="hover:text-[#F28A1E] transition">Refund & Cancellation</Link></li>
              <li><Link href="/legal/terms" className="hover:text-[#F28A1E] transition">Terms of Service</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-[#F28A1E] transition">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#DDE8DF]/75">
          <p>&copy; {new Date().getFullYear()} VENORA. Founded by Hardik, Ritik, Nancy &amp; Khushi. Seeded demo data marked clearly.</p>
          <p>Delhi NCR Commercial Space Pilot</p>
        </div>
      </div>
    </footer>
  );
}
