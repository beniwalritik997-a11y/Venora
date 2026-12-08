import Link from "next/link";

const LEGAL_DOCS: Record<string, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }> = {
  terms: {
    title: "Terms of Service",
    updated: "December 2026 (Pilot Edition)",
    sections: [
      {
        heading: "1. Scope of Platform",
        body: "VENORA operates a curated marketplace connecting businesses seeking short- and medium-term commercial spaces in Delhi NCR with property owners and operators. Venora is not a traditional real estate broker.",
      },
      {
        heading: "2. Booking Lifecycle & Conduct",
        body: "All booking requests are subject to host review. Once approved and paid, both Business Seekers and Property Owners agree to honor the confirmed dates, capacity limits, and listed house rules.",
      },
      {
        heading: "3. Demo Environment Notice",
        body: "Seeded listings and demo transactions on this pilot instance are illustrative sample records clearly flagged as Demo Data.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    updated: "December 2026 (Pilot Edition)",
    sections: [
      {
        heading: "1. Data We Collect",
        body: "We collect account credentials, profile/company details (including optional GSTIN for invoicing), KYC verification documents submitted by hosts, and booking/message activity required to run the marketplace.",
      },
      {
        heading: "2. Document Security",
        body: "Verification deeds and KYC documents are accessible strictly to the submitting owner and authorized Venora verification admins.",
      },
      {
        heading: "3. Cookies & Preferences",
        body: "Essential httpOnly cookies maintain secure authentication sessions. Local storage preserves theme, language (EN/HI), and compare tray preferences.",
      },
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    updated: "December 2026 (Pilot Edition)",
    sections: [
      {
        heading: "1. Flexible Policy",
        body: "100% rental + refundable deposit if cancelled 24+ hours before start time; 50% rental + 100% deposit if cancelled within 24 hours prior to start.",
      },
      {
        heading: "2. Moderate Policy",
        body: "100% rental + deposit if cancelled 72+ hours before start; 50% rental + deposit between 24h and 72h prior to start.",
      },
      {
        heading: "3. Strict Policy",
        body: "50% rental + 100% deposit if cancelled 7+ days before start; deposits are always refunded in full when no damage claims apply.",
      },
    ],
  },
  guidelines: {
    title: "Listing & Verification Guidelines",
    updated: "December 2026 (Pilot Edition)",
    sections: [
      {
        heading: "1. 5-Point Verification Standard",
        body: "Every listing undergoes review for ownership/sublet authorization, host identity KYC, basic commercial fire & power safety compliance, accurate photos, and all-inclusive transparent pricing.",
      },
      {
        heading: "2. Prohibited Conduct",
        body: "Duplicate spam listings, bait-and-switch pricing, unverified third-party subletting, and off-platform fee circumvention are prohibited and may lead to suspension.",
      },
    ],
  },
};

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug] || LEGAL_DOCS.terms;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 space-y-6">
      <div className="glass-card-strong p-8 sm:p-10 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--glass-border)] pb-4">
          {Object.entries(LEGAL_DOCS).map(([k, v]) => (
            <Link
              key={k}
              href={`/legal/${k}`}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                k === slug ? "bg-[#123D2F] text-white" : "glass-card"
              }`}
            >
              {v.title}
            </Link>
          ))}
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">{doc.updated}</span>
          <h1 className="text-3xl font-extrabold mt-1">{doc.title}</h1>
        </div>
        <div className="space-y-5">
          {doc.sections.map((s) => (
            <section key={s.heading} className="space-y-1.5">
              <h2 className="text-lg font-bold">{s.heading}</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
