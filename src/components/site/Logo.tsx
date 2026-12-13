import { cn } from "@/lib/utils";
import { useState } from "react";

export function Wordmark({ className }: { className?: string }) {
  const [error, setError] = useState(false);

  // Displays your uploaded logo with responsive height (compact on mobile so the cart pill has plenty of room).
  // Falls back seamlessly to text if the image is still loading or missing.
  if (!error) {
    return (
      <img
        src="./logo.png"
        alt="Urbanate Designs & Apparel"
        onError={() => setError(true)}
        className={cn(
          "h-7 w-auto object-contain transition-opacity sm:h-8",
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "font-display text-[12.5px] font-extrabold uppercase tracking-[0.06em] text-foreground whitespace-nowrap sm:text-[15px] sm:tracking-[0.22em]",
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



