"use client";

import { useId } from "react";
import { Info } from "lucide-react";

/** Small accessible info tooltip for technical comparison terms. */
export function TooltipHint({
  label,
  text,
  align = "center",
  className = "",
}: {
  label: string;
  text: string;
  align?: "center" | "right";
  className?: string;
}) {
  const id = useId();
  return (
    <span className={`group relative inline-flex align-middle ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        className="inline-flex size-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-green"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none absolute top-full z-50 mt-2 hidden w-60 rounded-lg bg-navy px-3 py-2 text-left text-[11px] leading-relaxed font-normal whitespace-normal text-white shadow-lg group-hover:block group-focus-within:block ${
          align === "right" ? "right-0" : "left-1/2 -translate-x-1/2"
        }`}
      >
        {text}
      </span>
    </span>
  );
}
