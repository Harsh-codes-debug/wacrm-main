"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  evaluatePasswordStrength,
  MIN_PASSWORD_LENGTH,
} from "@/lib/auth/validation";

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  describedBy?: string;
  showStrength?: boolean;
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete = "current-password",
  required = true,
  disabled = false,
  error = null,
  describedBy,
  showStrength = false,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const errorId = error ? `${id}-error` : undefined;
  const strengthId = showStrength ? `${id}-strength` : undefined;
  const ariaDescribedBy =
    [describedBy, errorId, strengthId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={ariaDescribedBy}
          className="h-10 pr-10 border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/30"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[12px] font-medium text-destructive"
        >
          {error}
        </p>
      )}

      {showStrength && (
        <PasswordStrengthMeter id={strengthId!} password={value} />
      )}
    </div>
  );
}

function PasswordStrengthMeter({
  id,
  password,
}: {
  id: string;
  password: string;
}) {
  if (!password) {
    return (
      <p id={id} className="text-[12px] text-muted-foreground">
        At least {MIN_PASSWORD_LENGTH} characters with letters and numbers.
      </p>
    );
  }

  const strength = evaluatePasswordStrength(password);
  const barColor =
    strength.score >= 4
      ? "bg-status-good"
      : strength.score === 3
        ? "bg-primary"
        : strength.score === 2
          ? "bg-status-warning"
          : "bg-destructive";
  const labelColor =
    strength.score >= 4
      ? "text-status-good"
      : strength.score === 3
        ? "text-primary"
        : strength.score === 2
          ? "text-status-warning"
          : "text-destructive";

  return (
    <div id={id} className="space-y-1">
      <div className="flex items-center gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1 flex-1 rounded-full transition-colors ${
              strength.score >= segment ? barColor : "bg-border"
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-[11.5px]">
        <span className="text-muted-foreground">{strength.feedback}</span>
        <span className={`shrink-0 font-medium ${labelColor}`}>
          {strength.label}
        </span>
      </div>
    </div>
  );
}
