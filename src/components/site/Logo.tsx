import { cn } from "@/lib/utils";
import { useState } from "react";

export function Wordmark({ className }: { className?: string }) {
  const [error, setError] = useState(false);

  // Larger centered logo, filled solid black on light mode (white on dark mode), with text fallback if missing.
  if (!error) {
    return (
      <img
        src="./logo.png"
        alt="Urbanate Designs & Apparel"
        onError={() => setError(true)}
        className={cn(
          "h-10 w-auto max-w-[180px] object-contain brightness-0 transition-opacity dark:invert sm:h-12 sm:max-w-[220px]",
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "whitespace-nowrap font-display text-[14px] font-extrabold uppercase tracking-[0.12em] text-foreground sm:text-[18px] sm:tracking-[0.2em]",
        className,
      )}
    >
      Urbanate Designs
    </span>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return null;
}




