"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/providers";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        toast(data.message, "success");
        if (data.devResetUrl) setDevUrl(data.devResetUrl);
      } else {
        toast(data.error || "Failed", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-card-strong p-7 space-y-5">
        <h1 className="text-2xl font-extrabold">Reset Your Password</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Enter your account email to receive a 30-minute reset link.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.in"
            className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#F28A1E] text-white font-bold py-2.5 text-sm"
          >
            {submitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
        {devUrl && (
          <div className="rounded-xl bg-white/60 dark:bg-white/10 p-3 text-xs space-y-1">
            <p className="font-bold">Dev Reset Link:</p>
            <Link href={devUrl} className="underline break-all text-[#F28A1E]">
              {devUrl}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
