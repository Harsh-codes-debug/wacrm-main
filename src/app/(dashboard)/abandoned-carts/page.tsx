"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { AbandonedCartsView } from "@/components/elcolonia/abandoned-carts-view";
import { AbandonedCartsLiveView } from "@/components/elcolonia/live-commerce-views";

export default function AbandonedCartsPage() {
  const { isDemo } = useDemo();
  return isDemo ? <AbandonedCartsView /> : <AbandonedCartsLiveView />;
}
