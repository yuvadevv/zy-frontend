import type { Metadata } from "next";
import { AppProvider } from "@/providers/AppProvider";
import { InstallBanner } from "@/features/pwa/InstallBanner";
import { BootstrapGuard } from "@/features/bootstrap/components/BootstrapGuard";
import { constructMetadata, siteConfig } from "@/lib/seo/metadata";

import "../styles/globals.css";
import { Manrope } from "next/font/google";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = constructMetadata();

export const viewport = {
  themeColor: "#FF6B00",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><AppProvider><BootstrapGuard>{children}</BootstrapGuard><InstallBanner /></AppProvider></body>
    </html>
  );
}
