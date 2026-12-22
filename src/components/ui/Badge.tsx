import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "income" | "expense" | "warning" | "info" | "neutral" | "notAvailable";
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  size = "md",
  className,
  ...props
}) => {
  const baseStyles = "inline-flex items-center font-medium rounded-full select-none whitespace-nowrap";

  const variants = {
    default: "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--surface-border)]",
    income: "bg-[#16845B]/12 text-[#16845B] dark:text-[#4ad19e] border border-[#16845B]/25",
    expense: "bg-[#C74747]/12 text-[#C74747] dark:text-[#f08080] border border-[#C74747]/25",
    warning: "bg-[#D99A28]/15 text-[#9a6b14] dark:text-[#e5b85c] border border-[#D99A28]/35",
    info: "bg-[#43236B]/10 text-[#43236B] dark:text-[#D8C8EC] border border-[#43236B]/20 dark:border-[#D8C8EC]/30",
    neutral: "bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--surface-border)]",
    notAvailable:
      "bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--surface-border)] font-mono tracking-tight",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-0.5 text-xs",
  };

  return (
    <span className={cn(baseStyles, variants[variant], sizes[size], className)} {...props}>
      {children}
    </span>
  );
};
