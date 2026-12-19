"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { suggestEmailTypo } from "@/lib/auth/validation";

interface EmailFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
}

export function EmailField({
  id = "email",
  label = "Email",
  value,
  onChange,
  onBlur,
  error = null,
  placeholder = "name@company.com",
  disabled = false,
  required = true,
  autoComplete = "email",
}: EmailFieldProps) {
  const suggestion = !error && value.trim() ? suggestEmailTypo(value) : null;
  const errorId = error ? `${id}-error` : undefined;
  const hintId = suggestion ? `${id}-suggestion` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <Label
        htmlFor={id}
        className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
      >
        {label}
      </Label>
      <Input
        id={id}
        type="email"
        inputMode="email"
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const trimmed = value.trim();
          if (trimmed !== value) {
            onChange(trimmed);
          }
          onBlur?.();
        }}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="h-10 border-[#E4E4E7] bg-white text-[#18181B] placeholder:text-[#71717A] focus-visible:border-[#2563EB] focus-visible:ring-[#2563EB]/30 dark:border-border dark:bg-card dark:text-foreground"
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[12px] font-medium text-[#DC2626]"
        >
          {error}
        </p>
      )}
      {suggestion && (
        <p
          id={hintId}
          className="text-[12px] text-[#52525B] dark:text-muted-foreground"
        >
          Did you mean{" "}
          <button
            type="button"
            onClick={() => onChange(suggestion)}
            className="font-medium text-[#2563EB] underline-offset-2 hover:underline"
          >
            {suggestion}
          </button>
          ?
        </p>
      )}
    </div>
  );
}
