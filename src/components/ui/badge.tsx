import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        violet:
          "bg-violet-500/15 text-violet-300 border border-violet-500/30",
        darkGlass:
          "bg-white/5 text-slate-300 border border-white/10",
        critical:
          "bg-rose-50 text-rose-700 border border-rose-200",
        high:
          "bg-orange-50 text-orange-700 border border-orange-200",
        medium:
          "bg-amber-50 text-amber-700 border border-amber-200",
        low:
          "bg-sky-50 text-sky-700 border border-sky-200",
        success:
          "bg-emerald-50 text-emerald-700 border border-emerald-200",
        neutral:
          "bg-slate-100 text-slate-700 border border-slate-200",
      },
    },
    defaultVariants: {
      variant: "violet",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
