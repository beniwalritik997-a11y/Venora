"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Bell,
  Building2,
  GitCompareArrows,
  Globe,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserCircle2,
  X,
} from "lucide-react";
import { useAuth, useCompare, useI18n } from "@/components/providers";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const { compareIds } = useCompare();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    const es = new EventSource("/api/realtime/stream");
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setUnreadCount((data.unreadNotifications || 0) + (data.unreadMessages || 0));
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, [user]);

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/dashboard/admin"
      : user?.role === "OWNER"
      ? "/dashboard/owner"
      : "/dashboard/business";

  const navLinks = [
    { href: "/explore", label: t("nav.explore") },
    { href: "/how-it-works", label: t("nav.howItWorks") },
    { href: "/for-owners", label: t("nav.forOwners") },
    { href: "/pricing", label: t("nav.pricing") },
    { href: "/about", label: t("nav.about") },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "py-2 px-3 sm:px-6" : "py-3.5 px-3 sm:px-8"
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className={`mx-auto max-w-7xl glass-card-strong px-4 sm:px-6 flex items-center justify-between transition-all duration-300 ${
          scrolled ? "h-14 rounded-2xl" : "h-16 rounded-[22px]"
        }`}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group focus:outline-none">
          <span className="h-9 w-9 rounded-xl bg-[#123D2F] text-[#FBF6EA] flex items-center justify-center shadow-md group-hover:scale-105 transition">
            <Building2 className="h-5 w-5 text-[#F28A1E]" />
          </span>
          <div className="leading-none">
            <span className="font-extrabold tracking-tight text-lg text-[#123D2F] dark:text-[#FBF6EA]">
              VENORA
            </span>
            <span className="hidden sm:block text-[10px] font-medium tracking-wider uppercase text-[#1F6B4F] dark:text-[#DDE8DF]">
              {t("motto")}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-[#123D2F] text-[#FBF6EA] dark:bg-[#F28A1E] dark:text-white"
                    : "hover:bg-[#123D2F]/10 dark:hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Compare Pill */}
          {compareIds.length > 0 && (
            <Link
              href="/compare"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#F28A1E]/15 border border-[#F28A1E]/40 text-[#b85f06] dark:text-[#F9E3D3] px-3 py-1.5 text-xs font-semibold hover:bg-[#F28A1E]/25 transition"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Compare ({compareIds.length})
            </Link>
          )}

          {/* EN / HI toggle */}
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "hi" : "en")}
            aria-label="Toggle language English or Hindi"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border border-[var(--glass-border)] hover:bg-black/5 dark:hover:bg-white/10 transition"
          >
            <Globe className="h-3.5 w-3.5 text-[#1F6B4F] dark:text-[#F28A1E]" />
            <span>{locale.toUpperCase()}</span>
          </button>

          {/* Theme toggle */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle dark or light theme"
              className="h-9 w-9 rounded-xl flex items-center justify-center border border-[var(--glass-border)] hover:bg-black/5 dark:hover:bg-white/10 transition"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[#F28A1E]" />
              ) : (
                <Moon className="h-4 w-4 text-[#123D2F]" />
              )}
            </button>
          )}

          {user ? (
            <>
              <Link
                href={`${dashboardHref}?tab=notifications`}
                aria-label="Notifications"
                className="relative h-9 w-9 rounded-xl flex items-center justify-center border border-[var(--glass-border)] hover:bg-black/5 dark:hover:bg-white/10 transition"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-[#F28A1E] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                href={dashboardHref}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#123D2F] dark:bg-[#1F6B4F] text-[#FBF6EA] px-3.5 py-2 text-xs font-semibold hover:opacity-95 transition"
              >
                <UserCircle2 className="h-4 w-4 text-[#F28A1E]" />
                <span>{user.role === "ADMIN" ? "Admin Panel" : user.role === "OWNER" ? "Host Hub" : "Dashboard"}</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                aria-label="Sign out"
                className="hidden sm:flex h-9 w-9 rounded-xl items-center justify-center border border-[var(--glass-border)] hover:bg-red-500/10 hover:text-red-600 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition"
              >
                {t("nav.login")}
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white text-sm font-semibold shadow-md transition"
              >
                {t("nav.signup")}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle mobile menu"
            className="lg:hidden h-9 w-9 rounded-xl flex items-center justify-center border border-[var(--glass-border)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden mt-2 mx-auto max-w-7xl glass-card-strong p-4 flex flex-col gap-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/compare"
            onClick={() => setMobileOpen(false)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10"
          >
            Compare Spaces ({compareIds.length})
          </Link>
          <div className="pt-2 border-t border-[var(--glass-border)] flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#123D2F] text-white text-center text-sm font-semibold"
                >
                  Open {user.role} Dashboard
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setMobileOpen(false);
                    router.push("/");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[var(--glass-border)] text-sm font-semibold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[var(--glass-border)] text-center text-sm font-semibold"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F28A1E] text-white text-center text-sm font-semibold"
                >
                  {t("nav.signup")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
