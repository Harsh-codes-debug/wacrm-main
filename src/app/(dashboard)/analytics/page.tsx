"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { AnalyticsView } from "@/components/elcolonia/analytics-view";
import { AnalyticsLiveView } from "@/components/elcolonia/live-commerce-views";

export default function AnalyticsPage() {
  const { isDemo } = useDemo();
  return isDemo ? <AnalyticsView /> : <AnalyticsLiveView />;
}
