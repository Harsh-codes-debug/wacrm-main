"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { TemplatesDemoView } from "@/components/elcolonia/templates-view";
import { TemplateManager } from "@/components/settings/template-manager";

export default function TemplatesPage() {
  const { isDemo } = useDemo();
  return isDemo ? <TemplatesDemoView /> : <TemplateManager />;
}
