import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-[13px] font-semibold whitespace-nowrap",
    "transition-[background-color,border-color,color,opacity] duration-200",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "border border-transparent bg-foreground text-background shadow-[0_1px_2px_rgb(14_26_58/0.16)] hover:bg-[#1d2b52]",
        accent:
          "border border-transparent bg-accent text-accent-foreground shadow-[0_1px_2px_rgb(14_26_58/0.14),inset_0_1px_0_rgb(255_255_255/0.14)] hover:bg-accent-hover",
        secondary:
          "border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(14_26_58/0.05)] hover:border-border-strong hover:bg-surface-2",
        danger: "border border-bad/50 bg-card text-bad hover:bg-bad/8",
        ghost:
          "border border-transparent text-muted-foreground hover:bg-accent-soft hover:text-foreground",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-8 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { busy?: boolean };

export function Button({
  className,
  variant,
  size,
  busy = false,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
