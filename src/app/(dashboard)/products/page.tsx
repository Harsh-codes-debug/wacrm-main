"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { ProductsView } from "@/components/elcolonia/products-view";
import { ProductsLiveView } from "@/components/elcolonia/live-commerce-views";

export default function ProductsPage() {
  const { isDemo } = useDemo();
  return isDemo ? <ProductsView /> : <ProductsLiveView />;
}
