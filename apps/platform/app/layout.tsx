import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";
import { WizeLens } from "@/components/wizelens";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "RocketEase", template: "%s · RocketEase" },
  description: "Effortless Launch. Better by Design.",
  icons: { icon: "/icon.png" },
  robots: { index: false, follow: false },
};

// Rendered per request: Next.js stamps this request's CSP nonce on its scripts, and a prebuilt page has none.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" data-theme="rke" className={inter.variable}>
      <body className="min-h-dvh bg-base-100 text-base-content antialiased">
        <AppProviders>{children}</AppProviders>
        <WizeLens />
      </body>
    </html>
  );
}
