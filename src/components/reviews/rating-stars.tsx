"use client";

import { Star } from "lucide-react";
import { cn } from "cn";

type RatingStarsProps = {
  rating: number;
  max?: number;
  size?: number;
  className?: string;
  showText?: boolean;
};

export function RatingStars({
  rating,
  max = 5,
  size = 16,
  className,
  showText = false,
}: RatingStarsProps) {
  const stars = [];
  for (let i = 1; i <= max; i++) {
    const fill = i <= rating;
    stars.push(
      <Star
        key={i}
        size={size}
        className={cn(
          className ?? "",
          fill ? "text-brand-green" : "text-slate-400"
        )}
      />
    );
  }

  return (
    <div className="flex items-center gap-1">
      {stars}
      {showText && (
        <span className="ml-1 text-xs text-slate-600">{rating.toFixed(1)} / {max}</span>
      )}
    </div>
  );
}

export function StarRatingDisplay({
  rating,
  className,
}: {
  rating: number | null;
  className?: string;
}) {
  if (rating === null) {
    return (
      <span className={cn(className, "text-slate-500 text-xs")}>Not rated</span>
    );
  }
  return (
    <div className={cn(className, "flex items-center gap-1")}>
      <RatingStars rating={Math.round(rating * 2) / 2} size={14} />
      <span className="ml-1 text-xs font-medium text-slate-900">{rating.toFixed(1)}</span>
    </div>
  );
}
