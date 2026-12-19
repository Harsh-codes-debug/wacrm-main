import type { ReactNode } from "react";
import { ElColoniaLogo } from "@/components/layout/elcolonia-logo";

interface AuthCardShellProps {
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCardShell({ children, footer }: AuthCardShellProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] px-4 py-10 text-[#18181B] dark:bg-background dark:text-foreground">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex justify-center">
          <ElColoniaLogo size="md" showSubtitle />
        </div>

        <div className="rounded-lg border border-[#E4E4E7] bg-white p-6 shadow-xs sm:p-7 dark:border-border dark:bg-card">
          {children}
        </div>

        {footer ?? (
          <p className="mt-5 text-center text-[12px] text-[#52525B] dark:text-muted-foreground">
            Elcolonia Shan Private Limited · elcolonia.in
          </p>
        )}
      </div>
    </div>
  );
}

export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="my-4 flex items-center gap-3 text-[12px] text-[#52525B] dark:text-muted-foreground">
      <div className="h-px flex-1 bg-[#E4E4E7] dark:bg-border" />
      <span>{label}</span>
      <div className="h-px flex-1 bg-[#E4E4E7] dark:bg-border" />
    </div>
  );
}
