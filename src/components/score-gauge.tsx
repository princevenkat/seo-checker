import { cn } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  theme?: "light" | "dark";
  label?: string;
}

export function ScoreGauge({
  score,
  size = 148,
  strokeWidth = 11,
  theme = "light",
  label = "Health Score",
}: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? "#10b981"
      : clamped >= 60
        ? "#8b5cf6"
        : clamped >= 40
          ? "#f59e0b"
          : "#ef4444";

  const statusText =
    clamped >= 80
      ? "Strong"
      : clamped >= 60
        ? "Needs Attention"
        : "Critical Issues";

  const statusClass =
    theme === "dark"
      ? clamped >= 80
        ? "text-emerald-400"
        : clamped >= 60
          ? "text-violet-300"
          : "text-amber-400"
      : clamped >= 80
        ? "text-emerald-600"
        : clamped >= 60
          ? "text-violet-600"
          : "text-amber-600";

  return (
    <div className="inline-flex flex-col items-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          className="-rotate-90 drop-shadow-[0_0_12px_rgba(139,92,246,0.22)]"
          aria-label={`${label}: ${clamped} out of 100`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={theme === "dark" ? "rgba(255,255,255,0.1)" : "#e2e8f0"}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={cn(
              "text-3xl font-bold tracking-tight tabular-nums",
              theme === "dark" ? "text-white" : "text-slate-900"
            )}
          >
            {clamped}
          </span>
          <span
            className={cn(
              "text-[11px] font-medium uppercase tracking-wider",
              theme === "dark" ? "text-slate-400" : "text-slate-500"
            )}
          >
            / 100
          </span>
        </div>
      </div>
      <span className={cn("mt-2 text-xs font-semibold", statusClass)}>
        {statusText}
      </span>
    </div>
  );
}
