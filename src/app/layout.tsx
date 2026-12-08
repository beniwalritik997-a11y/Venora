import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AssistantWidget } from "@/components/layout/AssistantWidget";
import { CookieBanner } from "@/components/layout/CookieBanner";

const headingFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["500", "600", "700", "800"],
});

const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "VENORA — Flexible commercial space, made simpler.",
    template: "%s | VENORA",
  },
  description:
    "Verified marketplace for flexible commercial space in Delhi NCR: offices, coworking desks, shops, kiosks, warehouses, studios, event pop-ups, and meeting rooms. Find · Book · Grow.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "VENORA — Flexible commercial space, made simpler.",
    description:
      "Find · Book · Grow across Delhi NCR with verified commercial listings, transparent GST pricing, and zero broker friction.",
    type: "website",
    locale: "en_IN",
    siteName: "VENORA",
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${headingFont.variable} ${bodyFont.variable} min-h-screen flex flex-col antialiased`}>
        <div className="venora-mesh-bg" aria-hidden="true">
          <div className="venora-orb absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#1F6B4F]/20 blur-3xl" />
          <div className="venora-orb absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-[#F28A1E]/20 blur-3xl" />
        </div>
        <AppProviders>
          <Navbar />
          <main className="flex-1 pt-20">{children}</main>
          <Footer />
          <AssistantWidget />
          <CookieBanner />
        </AppProviders>
      </body>
    </html>
  );
}
