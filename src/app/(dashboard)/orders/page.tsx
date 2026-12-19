"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { OrdersView } from "@/components/elcolonia/orders-view";
import { OrdersLiveView } from "@/components/elcolonia/live-commerce-views";

export default function OrdersPage() {
  const { isDemo } = useDemo();
  return isDemo ? <OrdersView /> : <OrdersLiveView />;
}
