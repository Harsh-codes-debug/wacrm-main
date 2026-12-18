"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, UserPlus } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcTeamMember } from "@/lib/demo/types";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    toast.info("Invitation simulated in Demo Mode (no email sent).");
    setOpen(false);
    setName("");
    setEmail("");
    setRole("agent");
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Team
        </h1>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          <UserPlus className="h-3.5 w-3.5" />
          Invite member
        </Button>
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Assigned chats</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.teamMembers.map((m) => (
                <tr key={m.id} className="hover:bg-muted/40">
                  <td className="px-4 py-2.5 font-medium text-foreground">{m.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{m.email}</td>
                  <td className="px-4 py-2.5">
                    {m.role === "owner" ? (
                      <span className="inline-flex rounded-md border border-border bg-muted px-2 py-0.5 text-[11.5px] font-medium text-foreground">
                        Owner
                      </span>
                    ) : (
                      <Select
                        value={m.role}
                        onValueChange={(v) => {
                          if (!v) return;
                          updateMemberRole(m.id, v as EcTeamMember["role"]);
                          toast.success(`Updated ${m.name} role.`);
                        }}
                      >
                        <SelectTrigger className="h-7.5 w-[110px] text-[12px] capitalize">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="agent">Agent</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-[12.5px] capitalize text-muted-foreground">
                    {m.status}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                    {m.assignedConversations}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
          Role permissions
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              Invite team member
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-3 text-[13px]">
            <div className="space-y-1">
              <Label htmlFor="tm-name">Full name</Label>
              <Input id="tm-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tm-email">Work email</Label>
              <Input
                id="tm-email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tm-role">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as EcTeamMember["role"])}>
                <SelectTrigger id="tm-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="agent">Agent</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Send invite</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
