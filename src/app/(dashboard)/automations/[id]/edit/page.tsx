"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { WorkflowBuilder } from "@/components/elcolonia/workflow-builder";
import type { EcWorkflow, WorkflowGraph, WorkflowRetryPolicy, WorkflowTriggerType } from "@/lib/workflows/types";

export default function EditAutomationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { isDemo, state } = useDemo();
  const [liveWorkflow, setLiveWorkflow] = useState<EcWorkflow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isDemo);

  const demoWorkflow = isDemo
    ? state.workflows.find((w) => w.id === id) ?? null
    : null;

  useEffect(() => {
    if (isDemo) return;
    let cancelled = false;
    fetch(`/api/workflows/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load workflow (HTTP ${res.status}).`);
        const body = (await res.json()) as { workflow: Record<string, unknown> };
        const w = body.workflow;
        if (cancelled) return;
        setLiveWorkflow({
          id: String(w.id),
          name: String(w.name ?? "Untitled"),
          description: String(w.description ?? ""),
          category: (w.category as EcWorkflow["category"]) ?? "operations",
          status: (w.status as EcWorkflow["status"]) ?? "draft",
          triggerType: (w.trigger_type as WorkflowTriggerType) ?? "manual",
          triggerConfig: (w.trigger_config as Record<string, unknown>) ?? {},
          requiresOptIn: Boolean(w.requires_opt_in ?? true),
          scheduleCron: (w.schedule_cron as string | null) ?? null,
          retryPolicy: (w.retry_policy as WorkflowRetryPolicy) ?? { maxRetries: 2, backoffSeconds: 30 },
          graph: (w.graph_json as WorkflowGraph) ?? { nodes: [], edges: [] },
          executionCount: Number(w.execution_count ?? 0),
          successCount: Number(w.success_count ?? 0),
          failedCount: Number(w.failed_count ?? 0),
          lastRunAt: (w.last_run_at as string | null) ?? null,
          createdAt: String(w.created_at ?? new Date().toISOString()),
          updatedAt: String(w.updated_at ?? new Date().toISOString()),
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load workflow.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isDemo]);

  const target = isDemo ? demoWorkflow : liveWorkflow;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !target) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-12 text-center">
        <p className="text-[13px] text-muted-foreground">
          {error ?? "Workflow not found."}
        </p>
        <Link
          href="/automations"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to automations
        </Link>
      </div>
    );
  }

  return <WorkflowBuilder key={target.id} initialWorkflow={target} />;
}
