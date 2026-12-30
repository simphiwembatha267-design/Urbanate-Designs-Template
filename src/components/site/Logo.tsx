import { cn } from "@/lib/utils";
import { useState } from "react";

export function Wordmark({ className }: { className?: string }) {
  const [error, setError] = useState(false);

  // Larger centered logo: crisp black letters on light mode, white letters on dark mode.
  if (!error) {
    return (
      <img
        src="./logo.png"
        alt="Urbanate Designs & Apparel"
        onError={() => setError(true)}
        className={cn(
          "h-10 w-auto max-w-[180px] object-contain invert mix-blend-multiply transition-opacity dark:invert-0 dark:mix-blend-screen sm:h-12 sm:max-w-[220px]",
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





