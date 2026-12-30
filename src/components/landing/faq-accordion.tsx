"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "What does SiteCheck AI inspect on my website?",
    a: "SiteCheck AI evaluates five core pillars: Page Speed & Core Web Vitals, Technical SEO, Mobile Experience, HTTP Security Headers, and User Experience clarity.",
  },
  {
    q: "Do I need to create an account or install anything?",
    a: "No. Public website scans require zero signup or code installation. Simply enter your URL to inspect your site and review your prioritized top 5 issues.",
  },
  {
    q: "How does the live website audit work?",
    a: "When you enter a public URL, SiteCheck AI runs Google PageSpeed Insights (mobile and desktop), HTML SEO/mobile/UX checks, and HTTP security header checks, then uses Gemini AI to explain and prioritize the verified findings. You can also view our labelled Sample Report anytime.",
  },
  {
    q: "Can your team fix the issues found in my audit?",
    a: "Yes. Every report connects directly to our web engineering team so you can request speed optimization, SEO fixes, mobile responsiveness upgrades, or a full redesign.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="rounded-2xl border border-white/10 bg-white/[0.03] transition-colors hover:border-white/20"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm sm:text-base font-medium text-white cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                  isOpen && "rotate-180 text-violet-400"
                )}
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 text-sm leading-relaxed text-slate-400">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
