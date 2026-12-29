import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface DemoBannerProps {
  message: string;
  theme?: "dark" | "light";
  className?: string;
}

export function DemoBanner({
  message,
  theme = "light",
  className,
}: DemoBannerProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm",
        theme === "dark"
          ? "border-violet-500/30 bg-violet-500/10 text-violet-200"
          : "border-violet-200 bg-violet-50 text-violet-900",
        className
      )}
    >
      <Info className="h-4 w-4 shrink-0 text-violet-500" />
      <span>{message}</span>
    </div>
  );
}
