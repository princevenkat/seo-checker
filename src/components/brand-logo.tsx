import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  theme?: "dark" | "light";
  className?: string;
}

export function BrandLogo({ theme = "dark", className }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 shadow-lg shadow-violet-600/25 ring-1 ring-white/20">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 text-white"
          aria-hidden="true"
        >
          <circle
            cx="11"
            cy="11"
            r="6.5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M16 16L20.5 20.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M8.5 11.2L10.3 13L13.8 9.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            theme === "dark" ? "text-white" : "text-slate-900"
          )}
        >
          SiteCheck <span className="text-violet-400">AI</span>
        </span>
        <span
          className={cn(
            "text-[10px] font-medium tracking-wider uppercase mt-0.5",
            theme === "dark" ? "text-slate-400" : "text-slate-500"
          )}
        >
          Website Microscope
        </span>
      </span>
    </Link>
  );
}
