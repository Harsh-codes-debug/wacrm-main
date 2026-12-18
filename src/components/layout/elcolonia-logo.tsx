import React from "react";
import { cn } from "@/lib/utils";

interface ElColoniaLogoProps {
  className?: string;
  showText?: boolean;
  showSubtitle?: boolean;
  collapsed?: boolean;
  size?: "sm" | "md" | "lg";
}

export function ElColoniaLogoMark({
  className = "h-7 w-7",
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md bg-foreground text-[11px] font-semibold tracking-tight text-background",
        className,
      )}
      aria-hidden="true"
    >
      EC
    </div>
  );
}

export function ElColoniaLogo({
  className,
  showText = true,
  showSubtitle = false,
  collapsed = false,
  size = "sm",
}: ElColoniaLogoProps) {
  const iconSize =
    size === "lg" ? "h-9 w-9 text-xs" : size === "md" ? "h-8 w-8 text-[11px]" : "h-7 w-7 text-[11px]";

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <ElColoniaLogoMark className={iconSize} />
      {showText && !collapsed && (
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[14px] font-semibold tracking-tight text-foreground">
            El Colonia
          </span>
          {showSubtitle && (
            <span className="truncate text-[12px] text-muted-foreground">
              Commerce CRM
            </span>
          )}
        </div>
      )}
    </div>
  );
}
