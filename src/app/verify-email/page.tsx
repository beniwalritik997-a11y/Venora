"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [msg, setMsg] = useState("Verifying your email...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMsg("Verification token missing.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatus(ok ? "ok" : "error");
        setMsg(d.message || d.error || "Done");
      })
      .catch(() => {
        setStatus("error");
        setMsg("Verification failed.");
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="glass-card-strong p-8 space-y-4">
        {status === "ok" ? (
          <CheckCircle2 className="h-12 w-12 text-[#1F6B4F] mx-auto" />
        ) : status === "error" ? (
          <XCircle className="h-12 w-12 text-rose-500 mx-auto" />
        ) : null}
        <h1 className="text-2xl font-extrabold">Email Verification</h1>
        <p className="text-sm text-[var(--text-secondary)]">{msg}</p>
        <Link href="/login" className="inline-block rounded-xl bg-[#F28A1E] text-white px-5 py-2.5 text-sm font-bold">
          Continue to Venora
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Verifying...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
