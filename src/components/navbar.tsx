"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Sample Report", href: "/report/demo" },
  { label: "Contact", href: "/contact" },
];

interface NavbarProps {
  theme?: "dark" | "light";
}

export function Navbar({ theme = "dark" }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isDark = theme === "dark";

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b backdrop-blur-xl transition-colors",
        isDark
          ? "border-white/10 bg-[#060918]/80 text-white"
          : "border-slate-200/80 bg-white/90 text-slate-900"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo theme={theme} />

        {/* Desktop Nav */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors",
                isDark
                  ? "text-slate-300 hover:text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/admin"
            className={cn(
              "text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors",
              isDark
                ? "text-slate-400 hover:text-white hover:bg-white/5"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            Admin Preview
          </Link>
          <Link href="/#scanner">
            <Button size="sm" variant="primary">
              Check Website
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className={cn(
            "md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
            isDark
              ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          )}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={cn(
            "md:hidden border-t px-4 py-4 space-y-3 shadow-xl",
            isDark
              ? "border-white/10 bg-[#080d22] text-slate-200"
              : "border-slate-200 bg-white text-slate-800"
          )}
        >
          <nav aria-label="Mobile" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isDark ? "hover:bg-white/5" : "hover:bg-slate-100"
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isDark ? "text-slate-400 hover:bg-white/5" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              Admin Preview
            </Link>
          </nav>
          <div className="pt-2 flex flex-col gap-2">
            <Link href="/#scanner" onClick={() => setMobileOpen(false)}>
              <Button className="w-full min-h-[44px]" variant="primary">
                Check Website
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
