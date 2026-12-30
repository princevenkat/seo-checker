import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://sitecheck.ai";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "SiteCheck AI — Your Website. Under the Microscope.",
    template: "%s | SiteCheck AI",
  },
  description:
    "Find website issues and unlock better performance. Uncover hidden problems affecting your speed, SEO, mobile experience, security, and UX with AI-powered recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#060918] text-slate-50 selection:bg-violet-500/30 selection:text-violet-100">
        {children}
      </body>
    </html>
  );
}
