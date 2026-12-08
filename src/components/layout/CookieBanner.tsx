"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("venora_cookie_consent")) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const accept = (mode: "all" | "essential") => {
    localStorage.setItem("venora_cookie_consent", mode);
    setVisible(false);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-[60] glass-card-strong p-4 shadow-2xl">
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Venora uses essential session cookies for authentication and preferences. Read our{" "}
        <Link href="/legal/privacy" className="underline text-[#F28A1E]">
          Privacy Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => accept("all")}
          className="rounded-xl bg-[#123D2F] text-[#FBF6EA] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#1F6B4F] transition"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => accept("essential")}
          className="rounded-xl border border-[var(--glass-border)] px-3.5 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
