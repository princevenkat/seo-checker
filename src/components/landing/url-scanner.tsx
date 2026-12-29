"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Globe, Sparkles, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isValidHttpUrl, normalizeUrlInput } from "@/lib/utils";

export function UrlScanner() {
  const router = useRouter();
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Please enter your website URL (e.g., https://yourwebsite.com).");
      return;
    }
    if (!isValidHttpUrl(url)) {
      setError("Please enter a valid domain or URL such as https://yourwebsite.com.");
      return;
    }
    setError(null);
    const normalized = normalizeUrlInput(url);
    router.push(`/analyzing?url=${encodeURIComponent(normalized)}`);
  }

  return (
    <div id="scanner" className="mx-auto w-full max-w-3xl scroll-mt-24">
      <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-violet-500/40 via-purple-500/25 to-indigo-500/40 shadow-[0_0_50px_-12px_rgba(124,58,237,0.45)]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="relative rounded-[15px] bg-[#0b1026]/95 p-2 sm:p-2.5 backdrop-blur-xl transition-all focus-within:ring-2 focus-within:ring-violet-500/40"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-violet-400/80" />
              <label htmlFor="website-url-input" className="sr-only">
                Website URL
              </label>
              <input
                id="website-url-input"
                type="url"
                inputMode="url"
                autoComplete="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://yourwebsite.com"
                aria-invalid={Boolean(error)}
                className="h-12 sm:h-14 w-full rounded-xl bg-white/[0.03] pl-12 pr-4 text-base text-white placeholder:text-slate-400 focus:bg-white/[0.05] focus:outline-none transition-colors"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              variant="primary"
              className="h-12 sm:h-14 w-full sm:w-auto shrink-0 px-7 text-base font-semibold shadow-xl shadow-violet-600/30"
            >
              Analyze My Website
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-left text-sm text-rose-400 pl-2">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-sm text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          Free instant scan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-violet-400" />
          No signup required
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-purple-400" />
          Real-time PageSpeed, SEO &amp; Security audit
        </span>
      </div>
    </div>
  );
}
