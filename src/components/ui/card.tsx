import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white text-slate-900 shadow-sm",
        className
      )}
      {...props}
    />
  );
}

export function DarkCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-white/[0.03] text-slate-50 backdrop-blur-xl shadow-2xl shadow-black/20",
        className
      )}
      {...props}
    />
  );
}
