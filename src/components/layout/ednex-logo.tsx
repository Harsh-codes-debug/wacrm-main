import React from "react";
import { cn } from "@/lib/utils";

interface EdnexLogoProps {
  className?: string;
  showText?: boolean;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function EdnexLogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white shadow-md shadow-indigo-500/20 ring-1 ring-white/20",
        className
      )}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-3/5 w-3/5"
      >
        {/* Academic cap crest with tech nodes */}
        <path
          d="M16 4L3 11L16 18L29 11L16 4Z"
          fill="url(#ednex-grad-1)"
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M7 13.5V20.5C7 24 11 27 16 27C21 27 25 24 25 20.5V13.5"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* WhatsApp communication spark node */}
        <circle cx="16" cy="21" r="2.5" fill="#38bdf8" />
        <path
          d="M29 11V19"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="ednex-grad-1" x1="3" y1="4" x2="29" y2="18" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#e0e7ff" stopOpacity="0.75" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function EdnexLogo({
  className,
  showText = true,
  showTagline = false,
  size = "md",
}: EdnexLogoProps) {
  const iconSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-11 w-11" : "h-8 w-8";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <EdnexLogoMark className={iconSize} />
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold tracking-tight text-foreground">
              Ednex<span className="text-indigo-500 dark:text-indigo-400">Academy</span>
            </span>
            <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
              WACRM
            </span>
          </div>
          {showTagline && (
            <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Learn • Innovate • Excel
            </span>
          )}
        </div>
      )}
    </div>
  );
}

