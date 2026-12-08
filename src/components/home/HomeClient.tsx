"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Laptop,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Warehouse,
  XCircle,
} from "lucide-react";
import { useI18n, useToast } from "@/components/providers";
import { ListingCard, type ListingCardData } from "@/components/ui/ListingCard";
import { NCR_CITIES, SPACE_TYPES, VERIFICATION_CHECKLIST_ITEMS } from "@/lib/constants";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  Laptop,
  Store,
  ShoppingBag,
  Warehouse,
  Camera,
  Sparkles,
  Users,
};

export function HomeClient({
  featuredListings,
  faqs,
}: {
  featuredListings: ListingCardData[];
  faqs: Array<{ id: string; question: string; answer: string; category: string }>;
}) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { toast } = useToast();

  // Glass Search Bar state
  const [city, setCity] = useState("ALL");
  const [spaceType, setSpaceType] = useState("ALL");
  const [duration, setDuration] = useState("MONTHLY");
  const [maxPrice, setMaxPrice] = useState("");
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city !== "ALL") params.set("city", city);
    if (spaceType !== "ALL") params.set("spaceType", spaceType);
    if (duration) params.set("duration", duration);
    if (maxPrice) params.set("maxPrice", maxPrice);
    router.push(`/explore?${params.toString()}`);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        toast(data.message || "Subscribed!", "success");
        setNewsletterEmail("");
      } else {
        toast(data.error || "Failed to subscribe", "error");
      }
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  const visibleFeatured = featuredListings.slice(carouselIdx, carouselIdx + 3);
  const displayFeatured =
    visibleFeatured.length === 3
      ? visibleFeatured
      : [...visibleFeatured, ...featuredListings.slice(0, Math.max(0, 3 - visibleFeatured.length))];

  return (
    <div className="space-y-24 pb-12">
      {/* 1. HERO + GLASS SEARCH BAR */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pt-6 sm:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="glass-card-strong p-6 sm:p-12 relative overflow-hidden"
        >
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F28A1E]/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-[#1F6B4F]/25 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#123D2F]/10 dark:bg-white/10 border border-[var(--glass-border)] px-3.5 py-1.5 text-xs font-semibold text-[#123D2F] dark:text-[#F9E3D3]">
              <ShieldCheck className="h-4 w-4 text-[#F28A1E]" />
              {t("hero.badge")}
            </span>

            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06]">
              {t("hero.title1")}{" "}
              <span className="bg-gradient-to-r from-[#1F6B4F] via-[#F28A1E] to-[#d96c06] bg-clip-text text-transparent">
                {t("hero.title2")}
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {t("hero.subtitle")}
            </p>
          </div>

          {/* Glass Search Bar */}
          <form
            onSubmit={handleSearch}
            className="relative z-10 mt-8 glass-card p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1">
                {t("search.location")}
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Select Delhi NCR city"
                className="glass-input rounded-xl px-3 py-2.5 text-sm font-medium"
              >
                <option value="ALL">All Delhi NCR</option>
                {NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1">
                {t("search.type")}
              </span>
              <select
                value={spaceType}
                onChange={(e) => setSpaceType(e.target.value)}
                aria-label="Select space type"
                className="glass-input rounded-xl px-3 py-2.5 text-sm font-medium"
              >
                <option value="ALL">All Commercial Types</option>
                {SPACE_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {locale === "hi" ? st.labelHi : st.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1">
                {t("search.duration")}
              </span>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                aria-label="Select booking duration"
                className="glass-input rounded-xl px-3 py-2.5 text-sm font-medium"
              >
                <option value="HOURLY">Hourly</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1">
                {t("search.budget")}
              </span>
              <input
                type="number"
                min={500}
                step={1000}
                placeholder="e.g. 80000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="glass-input rounded-xl px-3 py-2.5 text-sm font-medium"
              />
            </label>

            <div className="flex items-end">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full h-[42px] rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F28A1E]/25 transition"
              >
                <Search className="h-4 w-4" />
                {t("search.cta")}
              </motion.button>
            </div>
          </form>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Pilot Hubs:</span>
            {NCR_CITIES.map((c) => (
              <Link
                key={c}
                href={`/explore?city=${encodeURIComponent(c)}`}
                className="rounded-full bg-white/60 dark:bg-white/10 border border-[var(--glass-border)] px-3 py-1 hover:border-[#F28A1E] transition"
              >
                {c}
              </Link>
            ))}
            <span className="ml-auto text-[11px] italic">
              Note: Sample listings shown are seeded demo spaces for the NCR pilot.
            </span>
          </div>
        </motion.div>
      </section>

      {/* 2. FIND · BOOK · GROW (3-STEP SECTION) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">{t("motto")}</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">How Venora Simplifies Commercial Space</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: "01 · Find",
              title: "Compare Verified Spaces",
              desc: "Filter by Delhi NCR micro-market, space type, capacity, sq ft, amenities, and exact availability window—with zero duplicate broker listings.",
              icon: MapPin,
            },
            {
              step: "02 · Book",
              title: "Enquire, Review & Pay Transparently",
              desc: "Chat directly with verified hosts, receive fast approvals or custom counter-offers, and see service fees & 18% GST upfront.",
              icon: CheckCircle2,
            },
            {
              step: "03 · Grow",
              title: "Scale Without Lock-In Drag",
              desc: "Launch retail pop-ups, studio shoots, dark stores, or 20-seat offices without locking working capital into 6-month deposits.",
              icon: TrendingUp,
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">{card.step}</span>
                  <span className="h-10 w-10 rounded-2xl bg-[#123D2F]/10 dark:bg-white/10 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[#1F6B4F] dark:text-[#F28A1E]" />
                  </span>
                </div>
                <h3 className="text-xl font-bold">{card.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. FEATURED VERIFIED LISTINGS CAROUSEL */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#1F6B4F] dark:text-[#F28A1E]">
              Seeded Pilot Showcase
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold">Featured Verified Demo Spaces</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous featured spaces"
              onClick={() =>
                setCarouselIdx((i) => (i - 1 + Math.max(1, featuredListings.length)) % Math.max(1, featuredListings.length))
              }
              className="h-10 w-10 rounded-xl glass-card flex items-center justify-center hover:border-[#F28A1E]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next featured spaces"
              onClick={() => setCarouselIdx((i) => (i + 1) % Math.max(1, featuredListings.length))}
              className="h-10 w-10 rounded-xl glass-card flex items-center justify-center hover:border-[#F28A1E]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <Link
              href="/explore"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-[#F28A1E] ml-2"
            >
              View all 40 spaces <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayFeatured.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* 4. SPACE TYPE CATEGORY CARDS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Browse by Commercial Category</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            8 flexible space formats tailored for startups, D2C brands, creators, and logistics teams.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {SPACE_TYPES.map((st) => {
            const Icon = ICON_MAP[st.icon] || Building2;
            return (
              <Link
                key={st.value}
                href={`/explore?spaceType=${st.value}`}
                className="glass-card p-5 flex flex-col gap-3 hover:border-[#F28A1E] hover:-translate-y-1 transition-all group"
              >
                <span className="h-11 w-11 rounded-2xl bg-[#123D2F] text-[#FBF6EA] flex items-center justify-center group-hover:bg-[#F28A1E] transition-colors">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-bold text-sm sm:text-base">{locale === "hi" ? st.labelHi : st.label}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 flex items-center gap-1">
                    Explore NCR <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. WHY VENORA: PROBLEM VS SOLUTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-7 border-l-4 border-l-rose-500/70 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              The Old Commercial Leasing Friction
            </span>
            <h3 className="text-2xl font-extrabold">Why Businesses &amp; Hosts Get Stuck</h3>
            <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
              {[
                "Rigid 11-to-36 month lock-in leases that penalize agile teams.",
                "Heavy 3-to-6 month security deposits draining working capital.",
                "Opaque broker commissions, duplicate listings & inconsistent quotes.",
                "Commercial units sitting vacant for months between traditional tenants.",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-card p-7 border-l-4 border-l-[#1F6B4F] space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F6B4F] dark:text-[#F28A1E]">
              The Venora Marketplace Standard
            </span>
            <h3 className="text-2xl font-extrabold">Built for Flexibility &amp; Trust</h3>
            <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
              {[
                "Book by the hour, day, week, or month—with clear minimum stay rules.",
                "Live calculator displays base rate, service fee, GST & deposits upfront.",
                "5-point verification checklist audited before a space receives its badge.",
                "Owners monetize idle inventory while keeping approval & calendar control.",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 6. TRUST & VERIFICATION CHECKLIST + OWNER CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-card-strong p-7 sm:p-9 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#F28A1E]" />
            <h2 className="text-2xl font-extrabold">The Venora 5-Point Verification Checklist</h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Listings never receive the Verified badge automatically. Every submission goes through our Ops queue (led by COO Nancy) before public approval.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VERIFICATION_CHECKLIST_ITEMS.map((item) => (
              <div
                key={item.key}
                className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-3.5 flex items-start gap-2.5"
              >
                <CheckCircle2 className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E] shrink-0 mt-0.5" />
                <span className="text-xs font-semibold leading-snug">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[24px] bg-[#123D2F] text-[#FBF6EA] p-7 sm:p-9 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="absolute -right-14 -bottom-14 h-52 w-52 rounded-full bg-[#F28A1E]/25 blur-2xl" />
          <div className="relative z-10 space-y-3">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#F9E3D3]">
              For Property Owners &amp; Operators
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Turn Vacant Commercial Hours Into Predictable Yield
            </h2>
            <p className="text-sm text-[#DDE8DF] leading-relaxed">
              List offices, studios, retail bays, or storage in minutes. Review enquiries, counter-offer rates, and block dates on your own schedule.
            </p>
          </div>
          <div className="relative z-10 mt-6 flex flex-wrap gap-3">
            <Link
              href="/for-owners"
              className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold text-sm px-5 py-3 transition"
            >
              List Your Space
            </Link>
            <Link
              href="/how-it-works"
              className="rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm px-5 py-3 transition border border-white/20"
            >
              See Owner Flow
            </Link>
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION + NEWSLETTER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="glass-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-sm sm:text-base"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--glass-border)] pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="glass-card-strong p-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#F28A1E]">NCR Pilot Updates</span>
            <h3 className="text-2xl font-extrabold">Get New Verified Listings Weekly</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Receive curated commercial space drops across Delhi, Gurugram, Noida, Faridabad, Ghaziabad, and Sonipat.
            </p>
            <form onSubmit={handleNewsletter} className="space-y-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@company.in"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={newsletterSubmitting}
                className="w-full rounded-xl bg-[#123D2F] hover:bg-[#1F6B4F] text-[#FBF6EA] font-bold text-sm py-3 transition disabled:opacity-60"
              >
                {newsletterSubmitting ? "Subscribing..." : "Subscribe to Pilot Updates"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
