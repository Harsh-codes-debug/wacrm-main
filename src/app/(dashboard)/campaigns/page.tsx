"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { CampaignsDemoView } from "@/components/elcolonia/campaigns-view";
import BroadcastsPage from "../broadcasts/page";

export default function CampaignsPage() {
  const { isDemo } = useDemo();
  return isDemo ? <CampaignsDemoView /> : <BroadcastsPage />;
}
