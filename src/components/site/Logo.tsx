import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[15px] font-extrabold uppercase tracking-[0.22em] text-foreground",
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

