import React from "react";
import { cn } from "@/lib/utils";

interface ElColoniaLogoProps {
  className?: string;
  showText?: boolean;
  showSubtitle?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Minimal geometric monogram crest for El Colonia.
 * Draws from the diamond (◆) ornament used across elcolonia.in in the
 * brand's burnished antique gold and deep espresso palette.
 */
export function ElColoniaLogoMark({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-[#18130e] text-[#dfbd76]",
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[62%] w-[62%]"
      >
        {/* Outer architectural diamond frame */}
        <path
          d="M16 3.5L28.5 16L16 28.5L3.5 16L16 3.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="miter"
        />
        {/* Inner fine facet diamond */}
        <path
          d="M16 8.5L23.5 16L16 23.5L8.5 16L16 8.5Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        {/* Center jewel dot */}
        <path
          d="M16 13.2L18.8 16L16 18.8L13.2 16L16 13.2Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

export function ElColoniaLogo({
  className,
  showText = true,
  showSubtitle = false,
  size = "md",
}: ElColoniaLogoProps) {
  const iconSize =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <ElColoniaLogoMark className={iconSize} />
      {showText && (
        <div className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              "font-serif font-semibold tracking-[0.14em] text-foreground",
              size === "lg" ? "text-xl" : size === "sm" ? "text-[15px]" : "text-base",
            )}
          >
            ELCOLONIA
          </span>
          {showSubtitle && (
            <span className="mt-1 text-[11px] font-medium tracking-[0.06em] text-muted-foreground">
              Commerce CRM
            </span>
          )}
        </div>
      )}
    </div>
  );
}
