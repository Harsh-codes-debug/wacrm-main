"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { TeamDemoView } from "@/components/elcolonia/team-view";
import { MembersTab } from "@/components/settings/members-tab";

export default function TeamPage() {
  const { isDemo } = useDemo();
  return isDemo ? <TeamDemoView /> : <MembersTab />;
}
