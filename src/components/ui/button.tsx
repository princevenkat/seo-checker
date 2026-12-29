import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-purple-500 hover:shadow-violet-500/35 active:scale-[0.99]",
        secondary:
          "bg-white/10 text-white border border-white/15 hover:bg-white/15 backdrop-blur-sm",
        outlineLight:
          "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 shadow-xs",
        dark: "bg-slate-900 text-white hover:bg-slate-800 shadow-sm",
        ghost: "text-slate-300 hover:text-white hover:bg-white/5",
        ghostLight: "text-slate-600 hover:text-slate-900 hover:bg-slate-100",
      },
      size: {
        sm: "h-9 px-3.5 text-xs rounded-lg",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
