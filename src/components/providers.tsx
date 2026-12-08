"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DICTIONARY, type Locale } from "@/lib/i18n";

export interface AuthUser {
  id: string;
  email: string;
  role: "BUSINESS" | "OWNER" | "ADMIN";
  emailVerified: boolean;
  phone?: string | null;
  phoneVerified?: boolean;
  profile?: {
    fullName: string;
    city: string;
    bio?: string | null;
    preferredLang: string;
    notifyEmail: boolean;
    notifyInApp: boolean;
    bankAccountName?: string | null;
    bankAccountNo?: string | null;
    bankIfsc?: string | null;
    upiId?: string | null;
    kycStatus: string;
  } | null;
  company?: {
    name: string;
    gstNumber?: string | null;
    industry?: string | null;
    teamSize?: number | null;
    address?: string | null;
  } | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (k) => k,
});

interface CompareContextValue {
  compareIds: string[];
  toggleCompare: (slugOrId: string) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue>({
  compareIds: [],
  toggleCompare: () => {},
  clearCompare: () => {},
});

export interface ToastMessage {
  id: string;
  title: string;
  variant?: "success" | "error" | "info";
}

interface ToastContextValue {
  toast: (title: string, variant?: "success" | "error" | "info") => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useAuth() {
  return useContext(AuthContext);
}
export function useI18n() {
  return useContext(I18nContext);
}
export function useCompare() {
  return useContext(CompareContext);
}
export function useToast() {
  return useContext(ToastContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000 } } }));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [locale, setLocaleState] = useState<Locale>("en");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((title: string, variant: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, title, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    toast("Signed out cleanly", "info");
  }, [toast]);

  useEffect(() => {
    refreshUser();
    const savedLoc = localStorage.getItem("venora_lang") as Locale | null;
    if (savedLoc === "hi" || savedLoc === "en") setLocaleState(savedLoc);

    try {
      const savedCmp = JSON.parse(localStorage.getItem("venora_compare") || "[]");
      if (Array.isArray(savedCmp)) setCompareIds(savedCmp.slice(0, 3));
    } catch {
      // ignore
    }
  }, [refreshUser]);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    localStorage.setItem("venora_lang", loc);
  };

  const t = useCallback((key: string) => DICTIONARY[locale][key] || DICTIONARY.en[key] || key, [locale]);

  const toggleCompare = useCallback(
    (slugOrId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(slugOrId)) {
          const next = prev.filter((x) => x !== slugOrId);
          localStorage.setItem("venora_compare", JSON.stringify(next));
          toast("Removed from Compare", "info");
          return next;
        }
        if (prev.length >= 3) {
          toast("Compare supports up to 3 spaces at once", "error");
          return prev;
        }
        const next = [...prev, slugOrId];
        localStorage.setItem("venora_compare", JSON.stringify(next));
        toast("Added to Compare", "success");
        return next;
      });
    },
    [toast]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    localStorage.removeItem("venora_compare");
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
          <I18nContext.Provider value={{ locale, setLocale, t }}>
            <CompareContext.Provider value={{ compareIds, toggleCompare, clearCompare }}>
              <ToastContext.Provider value={{ toast }}>
                {children}
                {/* Toast Viewport */}
                <div
                  className="fixed bottom-20 right-5 z-[90] flex flex-col gap-2 max-w-sm pointer-events-none"
                  aria-live="polite"
                >
                  {toasts.map((item) => (
                    <div
                      key={item.id}
                      className={`pointer-events-auto glass-card-strong px-4 py-3 text-sm font-medium shadow-xl border-l-4 ${
                        item.variant === "error"
                          ? "border-l-red-500 text-red-700 dark:text-red-300"
                          : item.variant === "success"
                          ? "border-l-[#1F6B4F] text-[#123D2F] dark:text-[#DDE8DF]"
                          : "border-l-[#F28A1E]"
                      }`}
                    >
                      {item.title}
                    </div>
                  ))}
                </div>
              </ToastContext.Provider>
            </CompareContext.Provider>
          </I18nContext.Provider>
        </AuthContext.Provider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
