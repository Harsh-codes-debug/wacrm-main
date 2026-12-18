"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { WorkflowLogsView } from "@/components/elcolonia/workflow-logs-view";
import { RunStatusPill } from "@/components/elcolonia/automations-view";
import type { WorkflowRunStatus } from "@/lib/workflows/types";

interface LiveRun {
  id: string;
  status: WorkflowRunStatus;
  started_at: string;
  duration_ms: number;
  error_message: string | null;
  attempt_count: number;
}

export default function AutomationLogsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { isDemo } = useDemo();
  const [runs, setRuns] = useState<LiveRun[] | null>(isDemo ? [] : null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemo) return;
    fetch(`/api/workflows/${encodeURIComponent(id)}/runs`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { runs: LiveRun[] };
        setRuns(data.runs ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load logs."));
  }, [id, isDemo]);

  if (isDemo) return <WorkflowLogsView workflowId={id} />;

  if (error) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 py-10 text-center">
        <p className="text-[13px] text-status-critical">{error}</p>
        <Link href="/automations" className="text-[13px] underline">
          Back to automations
        </Link>
      </div>
    );
  }

  if (runs === null) {
    return (
      <div className="flex h-56 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <Link
        href="/automations"
        className="inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Automations
      </Link>
      <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
        Execution logs
      </h1>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Time</th>
              <th className="px-4 py-2.5">Error</th>
              <th className="px-4 py-2.5 text-right">Attempts</th>
              <th className="px-4 py-2.5 text-right">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {runs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  No runs recorded yet.
                </td>
              </tr>
            ) : (
              runs.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5"><RunStatusPill status={r.status} /></td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {new Date(r.started_at).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5 text-status-critical">{r.error_message ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.attempt_count}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.duration_ms}ms</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
