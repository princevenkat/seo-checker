import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#050814] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo theme="dark" />
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Your Website. Under the Microscope. SiteCheck AI helps business
              owners uncover speed bottlenecks, SEO gaps, mobile friction, and
              security risks—backed by practical engineering solutions.
            </p>
            <p className="text-xs text-slate-500">
              M1 Frontend Foundation • Demonstration flows clearly labelled.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#scanner" className="hover:text-white transition-colors">
                  Website Scanner
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-white transition-colors">
                  Audit Categories
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/report/demo" className="hover:text-white transition-colors">
                  Sample Audit Report
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Services & Access
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/contact" className="hover:text-white transition-colors inline-flex items-center gap-1">
                  Request Consultation
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/contact?service=Website+speed+optimization" className="hover:text-white transition-colors">
                  Speed Optimization
                </Link>
              </li>
              <li>
                <Link href="/contact?service=SEO+optimization" className="hover:text-white transition-colors">
                  Technical SEO
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Admin Console Preview
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© 2026 SiteCheck AI. All rights reserved.</p>
          <p>Find Website Issues. Unlock Better Performance.</p>
        </div>
      </div>
    </footer>
  );
}
