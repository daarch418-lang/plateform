import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { getProfile } from "@/lib/settings";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  return {
    title: { default: `${p.brandName} — From Shipment to Destination`, template: `%s · ${p.brandName}` },
    description: "International sea, air and road freight, customs coordination and secure storage, with shipment tracking and a customer portal.",
    robots: { index: true, follow: true },
  };
}

// Every page is rendered per-request so it receives the CSP nonce set by middleware.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#111111", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={manrope.variable}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-brand-yellow focus:px-4 focus:py-2">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
