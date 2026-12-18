"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, UserPlus } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcTeamMember } from "@/lib/demo/types";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PERMISSIONS = [
  { capability: "View dashboard, orders, customers, analytics", owner: true, admin: true, agent: true, viewer: true },
  { capability: "Reply in WhatsApp Inbox & update order tracking", owner: true, admin: true, agent: true, viewer: false },
  { capability: "Create campaigns & edit automations", owner: true, admin: true, agent: true, viewer: false },
  { capability: "Configure WooCommerce / WhatsApp / AI credentials", owner: true, admin: true, agent: false, viewer: false },
  { capability: "Invite team members & change roles", owner: true, admin: true, agent: false, viewer: false },
  { capability: "Transfer ownership / delete workspace", owner: true, admin: false, agent: false, viewer: false },
];

export function TeamDemoView() {
  const { state, inviteMember, updateMemberRole } = useDemo();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<EcTeamMember["role"]>("agent");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    inviteMember(name.trim(), email.trim(), role);
    toast.info("Team invitation simulated in Demo Mode (no email sent).");
    setOpen(false);
    setName("");
    setEmail("");
    setRole("agent");
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Team Management
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Role-based access aligned with database Row-Level Security policies (owner / admin / agent / viewer).
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <UserPlus className="mr-1.5 h-3.5 w-3.5" />
          Invite Member
        </Button>
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Assigned Chats</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.teamMembers.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-medium text-foreground">{m.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                  <td className="px-4 py-3">
                    {m.role === "owner" ? (
                      <span className="rounded-full border border-primary/30 bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                        Owner
                      </span>
                    ) : (
                      <select
                        aria-label={`Role for ${m.name}`}
                        value={m.role}
                        onChange={(e) => {
                          updateMemberRole(m.id, e.target.value as EcTeamMember["role"]);
                          toast.success(`Updated ${m.name} role.`);
                        }}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs capitalize"
                      >
                        <option value="admin">Admin</option>
                        <option value="agent">Agent</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                    {m.status}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-foreground">
                    {m.assignedConversations}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border bg-card-2 px-4 py-3 text-sm font-semibold text-foreground">
          Role Permission Matrix
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="px-4 py-2.5">Capability</th>
                <th className="px-4 py-2.5 text-center">Owner</th>
                <th className="px-4 py-2.5 text-center">Admin</th>
                <th className="px-4 py-2.5 text-center">Agent</th>
                <th className="px-4 py-2.5 text-center">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PERMISSIONS.map((p) => (
                <tr key={p.capability}>
                  <td className="px-4 py-2.5 text-foreground">{p.capability}</td>
                  {(["owner", "admin", "agent", "viewer"] as const).map((r) => (
                    <td key={r} className="px-4 py-2.5 text-center">
                      {p[r] ? (
                        <Check className="mx-auto h-4 w-4 text-status-good" />
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Team Member (Demo)</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-3">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Work Email</Label>
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as EcTeamMember["role"])}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="admin">Admin</option>
                <option value="agent">Agent</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Send Invite (Simulated)</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
