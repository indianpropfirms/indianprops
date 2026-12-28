import Link from "next/link";
import { cn } from "cn";

export function Logo({
  variant = "light",
  className,
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  return (
    <Link
      href="/#top"
      aria-label="IndianProps — home"
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-green",
        className
      )}
    >
      <span className="grid size-9 place-items-center rounded-lg bg-navy-soft ring-1 ring-brand-green/40">
        <svg
          viewBox="0 0 28 28"
          className="size-5"
          fill="none"
          aria-hidden="true"
        >
          <rect x="3" y="16" width="5" height="9" rx="1.2" fill="#64748B" />
          <rect x="11" y="11" width="5" height="14" rx="1.2" fill="#4ADE80" />
          <rect x="19" y="5" width="5" height="20" rx="1.2" fill="#22C55E" />
        </svg>
      </span>
      <span className="text-[1.15rem] font-bold tracking-tight">
        <span className={variant === "light" ? "text-white" : "text-navy"}>
          Indian
        </span>
        <span className={variant === "light" ? "text-[#34d399]" : "text-brand-green"}>
          Props
        </span>
      </span>
    </Link>
  );
}
