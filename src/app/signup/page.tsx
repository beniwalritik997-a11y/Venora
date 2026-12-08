"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, UserPlus } from "lucide-react";
import { NCR_CITIES } from "@/lib/constants";
import { useAuth, useToast } from "@/components/providers";

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const initialRole = searchParams.get("role") === "OWNER" ? "OWNER" : "BUSINESS";
  const [role, setRole] = useState<"BUSINESS" | "OWNER">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [city, setCity] = useState("Gurugram");
  const [submitting, setSubmitting] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, role, phone, companyName, city }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Signup failed", "error");
        return;
      }
      await refreshUser();
      if (data.devVerifyUrl) {
        setDevVerifyUrl(data.devVerifyUrl);
      }
      toast("Account created cleanly!", "success");
      setTimeout(() => {
        router.push(role === "OWNER" ? "/dashboard/owner" : "/dashboard/business");
      }, data.devVerifyUrl ? 1800 : 300);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
      <div className="glass-card-strong p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-1">
          <span className="inline-flex h-11 w-11 rounded-2xl bg-[#123D2F] text-[#F28A1E] items-center justify-center mb-2">
            <Building2 className="h-5 w-5" />
          </span>
          <h1 className="text-3xl font-extrabold">Create Your Venora Account</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Choose whether you are booking space or listing commercial space in Delhi NCR.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2 p-1.5 glass-card">
          <button
            type="button"
            onClick={() => setRole("BUSINESS")}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              role === "BUSINESS" ? "bg-[#123D2F] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            Business Seeker
          </button>
          <button
            type="button"
            onClick={() => setRole("OWNER")}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              role === "OWNER" ? "bg-[#F28A1E] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            Property Owner (Host)
          </button>
        </div>

        {devVerifyUrl && (
          <div className="rounded-xl bg-[#1F6B4F]/15 border border-[#1F6B4F]/30 p-3 text-xs space-y-1">
            <p className="font-bold">Dev Email Verification Link Generated:</p>
            <Link href={devVerifyUrl} className="underline break-all text-[#F28A1E]">
              {devVerifyUrl}
            </Link>
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-bold">Full Name</span>
            <input
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Sharma"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Work Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.in"
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Phone (Optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold">NCR City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
              >
                {NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            {role === "BUSINESS" && (
              <label className="block space-y-1">
                <span className="text-xs font-bold">Company Name (Optional)</span>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Ventures Pvt Ltd"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
                />
              </label>
            )}
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold">Password (min 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold py-3 text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? "Creating account..." : `Sign up as ${role === "OWNER" ? "Property Owner" : "Business Seeker"}`}
          </button>
        </form>

        <p className="text-xs text-center text-[var(--text-secondary)]">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#F28A1E] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl p-10"><div className="glass-card h-96 animate-pulse" /></div>}>
      <SignupContent />
    </Suspense>
  );
}
