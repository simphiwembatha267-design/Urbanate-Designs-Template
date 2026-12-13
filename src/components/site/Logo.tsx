import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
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


