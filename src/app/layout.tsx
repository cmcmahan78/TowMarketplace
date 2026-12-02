import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileNav from "@/components/MobileNav";

export const metadata: Metadata = {
  title: { default: "TowTruckMarket — Tow Trucks & Towing Equipment for Sale", template: "%s · TowTruckMarket" },
  description:
    "Buy and sell rollbacks, wreckers, rotators, repo trucks and towing equipment. Listings from owner-operators and dealers across the U.S.",
  applicationName: "TowTruckMarket",
  appleWebApp: { capable: true, title: "TowTruckMarket", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: [{ media: "(max-width: 767px)", color: "#ffffff" }, { color: "#0b1f44" }], width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav />
      </body>
    </html>
  );
}
