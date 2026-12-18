"use client";

import Link from "next/link";
import { ArrowLeft, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { TRIGGER_META_MAP } from "@/lib/workflows/types";
import { RunStatusPill } from "./automations-view";
import { Button } from "@/components/ui/button";

export function WorkflowLogsView({ workflowId }: { workflowId: string }) {
  const { state, runWorkflowDemo } = useDemo();
  const wf = state.workflows.find((w) => w.id === workflowId);
  const runs = state.workflowRuns.filter((r) => r.workflowId === workflowId);

  if (!wf) {
    return (
      <div className="mx-auto max-w-[1100px] space-y-4">
        <Link
          href="/automations"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to automations
        </Link>
        <div className="rounded-lg border border-border bg-card p-8 text-center text-[13px] text-muted-foreground">
          Workflow not found in demo workspace.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/automations"
            className="inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Automations
          </Link>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-foreground">
            {wf.name} — Execution logs
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const sample = TRIGGER_META_MAP[wf.triggerType]?.samplePayload ?? {};
              const run = runWorkflowDemo(wf.id, sample);
              if (run) toast.success(`Simulated run recorded (${run.status}).`);
            }}
          >
            Run test now
          </Button>
          <Link href={`/automations/${encodeURIComponent(wf.id)}/edit`}>
            <Button type="button" size="sm">Edit workflow</Button>
          </Link>
        </div>
      </div>

      {runs.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-[13px] text-muted-foreground">
          No executions recorded yet. Click “Run test now” to simulate this workflow.
        </div>
      ) : (
        <div className="space-y-3">
          {runs.map((run) => (
            <div key={run.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <RunStatusPill status={run.status} />
                  <span className="text-[12.5px] text-muted-foreground">
                    {new Date(run.startedAt).toLocaleString("en-IN")} · {run.durationMs}ms · {run.attemptCount} attempt(s)
                  </span>
                </div>
                {run.status === "failed" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[12px]"
                    onClick={() => {
                      runWorkflowDemo(wf.id, run.triggerPayload);
                      toast.info("Retry simulated.");
                    }}
                  >
                    <RotateCw className="h-3 w-3" />
                    Retry
                  </Button>
                )}
              </div>
              {run.errorMessage && (
                <p className="mt-2 text-[12.5px] text-status-critical">{run.errorMessage}</p>
              )}
              <ol className="mt-3 space-y-1.5 text-[12.5px]">
                {run.stepLogs.map((s, idx) => (
                  <li key={`${s.nodeId}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 rounded bg-muted/40 px-3 py-1.5">
                    <span className="font-medium text-foreground">{s.nodeLabel}</span>
                    <span className="text-muted-foreground">{s.message}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
