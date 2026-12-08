"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, LogIn, ShieldCheck } from "lucide-react";
import { useAuth, useToast } from "@/components/providers";

const DEMO_ACCOUNTS = [
  {
    role: "BUSINESS",
    label: "Business User (Seeker)",
    email: "business@venora.demo",
    pass: "VenoraDemo@123",
    redirect: "/dashboard/business",
  },
  {
    role: "OWNER",
    label: "Property Owner (Host)",
    email: "owner@venora.demo",
    pass: "VenoraDemo@123",
    redirect: "/dashboard/owner",
  },
  {
    role: "ADMIN",
    label: "Admin (Venora Ops)",
    email: "admin@venora.demo",
    pass: "VenoraDemo@123",
    redirect: "/dashboard/admin",
  },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const oauthNotice = searchParams.get("oauth_notice");
  const nextUrl = searchParams.get("next");

  const doLogin = async (loginEmail: string, loginPass: string, explicitRedirect?: string) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Sign in failed", "error");
        return;
      }
      await refreshUser();
      toast(`Welcome back, ${data.user.profile?.fullName || data.user.email}!`, "success");
      const roleDest =
        data.user.role === "ADMIN"
          ? "/dashboard/admin"
          : data.user.role === "OWNER"
          ? "/dashboard/owner"
          : "/dashboard/business";
      router.push(nextUrl || explicitRedirect || roleDest);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Login Form */}
      <div className="lg:col-span-7 glass-card-strong p-7 sm:p-9 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28A1E]">Welcome Back</span>
          <h1 className="text-3xl font-extrabold mt-1">Sign in to VENORA</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Access your bookings, verified listings, messages, and invoices.
          </p>
        </div>

        {oauthNotice === "google_not_configured" && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs font-medium">
            Google OAuth requires <code>GOOGLE_CLIENT_ID</code> &amp; <code>GOOGLE_CLIENT_SECRET</code> in <code>.env</code>. Use email/password or Demo Login below.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            doLogin(email, password);
          }}
          className="space-y-4"
        >
          <label className="block space-y-1">
            <span className="text-xs font-bold">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.in"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span>Password</span>
              <Link href="/forgot-password" className="text-[#F28A1E] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white font-bold py-3 text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="relative text-center">
          <div className="border-t border-[var(--glass-border)]" />
          <span className="px-3 text-xs text-[var(--text-secondary)] bg-[var(--bg-page)] relative -top-2.5">
            or continue with
          </span>
        </div>

        <a
          href="/api/auth/google"
          className="w-full rounded-xl glass-card py-2.5 text-sm font-bold flex items-center justify-center gap-2 hover:border-[#F28A1E] transition"
        >
          Continue with Google OAuth
        </a>

        <p className="text-xs text-center text-[var(--text-secondary)]">
          New to Venora?{" "}
          <Link href="/signup" className="font-bold text-[#F28A1E] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Demo Login Glass Card */}
      <aside className="lg:col-span-5 glass-card p-6 sm:p-7 space-y-4 border-2 border-[#1F6B4F]/30">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#F28A1E]" />
          <h2 className="text-xl font-extrabold">Demo Login (Pilot Sandbox)</h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Seeded accounts for testing every role end-to-end. Click any card below to sign in instantly:
        </p>

        <div className="space-y-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <div
              key={acc.role}
              className="rounded-2xl bg-white/65 dark:bg-white/5 border border-[var(--glass-border)] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1F6B4F] dark:text-[#F28A1E]">{acc.label}</span>
                <ShieldCheck className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E]" />
              </div>
              <div className="text-xs font-mono text-[var(--text-secondary)] space-y-0.5">
                <p>Email: {acc.email}</p>
                <p>Password: {acc.pass}</p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  doLogin(acc.email, acc.pass, acc.redirect);
                }}
                className="w-full rounded-xl bg-[#123D2F] hover:bg-[#1F6B4F] text-[#FBF6EA] py-2 text-xs font-bold transition"
              >
                1-Click Sign In as {acc.role}
              </button>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl p-10"><div className="glass-card h-80 animate-pulse" /></div>}>
      <LoginContent />
    </Suspense>
  );
}
