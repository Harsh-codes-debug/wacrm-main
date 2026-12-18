"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { WorkflowBuilder } from "@/components/elcolonia/workflow-builder";
import { getWorkflowTemplate } from "@/lib/workflows/templates";
import type { EcWorkflow } from "@/lib/workflows/types";

function NewWorkflowInner() {
  const params = useSearchParams();
  const tplSlug = params.get("template");
  const [draftMeta] = useState(() => ({
    id: `wf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    now: new Date().toISOString(),
  }));

  const initial: EcWorkflow = useMemo(() => {
    const { id, now } = draftMeta;
    const tpl = tplSlug ? getWorkflowTemplate(tplSlug) : undefined;
    if (tpl) {
      return {
        id,
        name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        status: "draft",
        triggerType: tpl.triggerType,
        triggerConfig: {},
        requiresOptIn: tpl.requiresOptIn,
        scheduleCron: tpl.scheduleCron ?? null,
        retryPolicy: { maxRetries: 2, backoffSeconds: 30 },
        graph: structuredClone(tpl.graph),
        executionCount: 0,
        successCount: 0,
        failedCount: 0,
        lastRunAt: null,
        createdAt: now,
        updatedAt: now,
      };
    }
    return {
      id,
      name: "Untitled workflow",
      description: "",
      category: "operations",
      status: "draft",
      triggerType: "order_placed",
      triggerConfig: {},
      requiresOptIn: true,
      scheduleCron: null,
      retryPolicy: { maxRetries: 2, backoffSeconds: 30 },
      graph: {
        nodes: [
          {
            id: "t1",
            type: "workflowNode",
            position: { x: 250, y: 60 },
            data: {
              label: "New order placed",
              kind: "trigger",
              triggerType: "order_placed",
              config: {},
            },
          },
        ],
        edges: [],
      },
      executionCount: 0,
      successCount: 0,
      failedCount: 0,
      lastRunAt: null,
      createdAt: now,
      updatedAt: now,
    };
  }, [tplSlug, draftMeta]);

  return <WorkflowBuilder key={tplSlug ?? "blank"} initialWorkflow={initial} isNew />;
}

export default function NewAutomationPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[600px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <NewWorkflowInner />
    </Suspense>
  );
}
