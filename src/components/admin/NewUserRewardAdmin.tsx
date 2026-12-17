import { useMemo, useState } from "react";
import { AlertTriangle, Check, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/dateTime";
import PointsAmount from "@/components/admin/PointsAmount";
import {
  activityEnd, creditedTotal, maxReward, pointsLabel, reviewClaim, rewardCost, saveRewardConfig, STATUS_LABEL, successfulCount,
  successfulTotal, tierRequirement, tierStatus, updateParticipant, useRewardState, validateConfig, type RewardConfig,
} from "@/lib/newUserReward";

/** Admin tools for the New User 7-Day Trading Reward: rules, progress, claim records and cost. */
export default function NewUserRewardAdmin({ canEdit }: { canEdit: boolean }) {
  const { config, participants } = useRewardState();
  const [draft, setDraft] = useState<RewardConfig>(config);
  const [search, setSearch] = useState("");
  const now = Date.now();

  const shown = participants.filter((p) => p.alias.toLowerCase().includes(search.trim().toLowerCase()));
  const claims = useMemo(
    () => participants
      .flatMap((p) => Object.entries(p.claims).map(([tierId, c]) => ({ p, tierId, c, tier: config.tiers.find((t) => t.id === tierId) })))
      .filter((r) => r.p.alias.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => b.c.at - a.c.at),
    [participants, config, search],
  );
  const pending = participants.reduce((n, p) => n + Object.values(p.claims).filter((c) => c.status === "in_review").length, 0);
  const paidCount = participants.reduce((n, p) => n + Object.values(p.claims).filter((c) => c.status === "claimed").length, 0);

  const setTier = (id: string, field: "threshold" | "reward", value: string) =>
    setDraft((d) => ({ ...d, tiers: d.tiers.map((t) => (t.id === id ? { ...t, [field]: Number(value) } : t)) }));
  const save = () => {
    const error = validateConfig(draft);
    if (error) return toast.error(error);
    saveRewardConfig(draft);
    toast.success("Reward rules saved");
  };
  const review = (alias: string, tierId: string, approve: boolean) => {
    updateParticipant(alias, (p) => reviewClaim(p, tierId, approve, Date.now()));
    toast.success(approve ? `Reward approved and credited to ${alias}` : `Reward rejected for ${alias}`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["New users in activity", participants.length.toLocaleString()],
          ["Rewards claimed", paidCount.toLocaleString()],
          ["Total reward cost", rewardCost(participants)],
          ["Waiting for review", pending.toLocaleString()],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-card p-4 text-center">
            <p className="font-heading text-2xl font-bold">{typeof value === "number" ? <PointsAmount value={value} /> : value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-4" aria-label="Activity rules">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-sm font-semibold">Activity rules</h3>
            <p className="text-xs text-muted-foreground">Up to <PointsAmount value={maxReward(draft)} /> per new user. Changes apply to rewards not yet claimed.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="nur-enabled" checked={draft.enabled} disabled={!canEdit} onCheckedChange={(enabled) => setDraft((d) => ({ ...d, enabled }))} />
              <Label htmlFor="nur-enabled" className="text-xs">Activity on</Label>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="nur-days" className="text-xs">Days after registration</Label>
              <Input id="nur-days" type="number" min={1} className="h-8 w-20" disabled={!canEdit} value={draft.windowDays}
                onChange={(e) => setDraft((d) => ({ ...d, windowDays: Number(e.target.value) }))} />
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {draft.tiers.map((t, i) => (
            <div key={t.id} className="space-y-2 rounded-lg border p-3">
              <p className="text-xs font-medium">Reward {i + 1}</p>
              {t.threshold === 0 && i === 0 ? (
                <p className="flex h-8 items-center text-xs text-muted-foreground">First successful transaction</p>
              ) : (
                <div>
                  <Label htmlFor={`nur-th-${t.id}`} className="text-[11px] text-muted-foreground">Total successful ≥ (points)</Label>
                  <Input id={`nur-th-${t.id}`} type="number" className="h-8" disabled={!canEdit} value={t.threshold} onChange={(e) => setTier(t.id, "threshold", e.target.value)} />
                </div>
              )}
              <div>
                <Label htmlFor={`nur-rw-${t.id}`} className="text-[11px] text-muted-foreground">Reward (points)</Label>
                <Input id={`nur-rw-${t.id}`} type="number" className="h-8" disabled={!canEdit} value={t.reward} onChange={(e) => setTier(t.id, "reward", e.target.value)} />
              </div>
            </div>
          ))}
        </div>
        {canEdit ? (
          <div className="mt-4 flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setDraft(config)}>Discard</Button>
            <Button size="sm" onClick={save}>Save rules</Button>
          </div>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">Only a Super Admin can change these rules.</p>
        )}
      </section>

      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input aria-label="Search customer alias" placeholder="Search customer alias" className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <section aria-label="User transaction progress">
        <h3 className="mb-2 font-heading text-sm font-semibold">User transaction progress</h3>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead><TableHead>Registered</TableHead><TableHead>Activity ends</TableHead>
                <TableHead className="text-right">Successful total</TableHead><TableHead className="text-right">Orders</TableHead>
                <TableHead>Rewards</TableHead><TableHead className="text-right">Credited</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((p) => (
                <TableRow key={p.alias}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {p.alias}
                    {p.suspicious && (
                      <span className="mt-0.5 flex items-center gap-1 font-sans text-[11px] font-normal text-warning">
                        <AlertTriangle className="h-3 w-3" /> {p.suspicious}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(p.registeredAt)}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(activityEnd(p, config))}{now >= activityEnd(p, config) && <span className="ml-1 text-muted-foreground">(ended)</span>}</TableCell>
                  <TableCell className="text-right text-xs font-medium"><PointsAmount value={successfulTotal(p, config)} /></TableCell>
                  <TableCell className="text-right text-xs">{successfulCount(p, config)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {config.tiers.map((t) => {
                        const s = tierStatus(p, t, config, now);
                        return (
                          <span key={t.id} title={`${pointsLabel(t.reward)} · ${STATUS_LABEL[s]}`}
                            className={`h-2.5 w-6 rounded-full ${s === "claimed" ? "bg-success" : s === "ready" ? "bg-sky-400" : s === "in_review" ? "bg-warning" : s === "rejected" ? "bg-destructive" : "bg-secondary"}`} />
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-xs font-medium"><PointsAmount value={creditedTotal(p)} /></TableCell>
                </TableRow>
              ))}
              {!shown.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">No customers found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>

      <section aria-label="Reward claim records">
        <h3 className="mb-2 font-heading text-sm font-semibold">Reward claim records</h3>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead><TableHead>Requirement</TableHead><TableHead className="text-right">Reward</TableHead>
                <TableHead>Status</TableHead><TableHead>Updated</TableHead><TableHead className="text-right">Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {claims.map(({ p, tierId, c, tier }) => (
                <TableRow key={`${p.alias}-${tierId}`}>
                  <TableCell className="font-mono text-xs font-semibold">{p.alias}</TableCell>
                  <TableCell className="text-xs">{tier ? tierRequirement(tier) : tierId}</TableCell>
                  <TableCell className="text-right text-xs font-medium"><PointsAmount value={c.amount} /></TableCell>
                  <TableCell className="text-xs">
                    <span className={c.status === "claimed" ? "text-success" : c.status === "in_review" ? "text-warning" : "text-destructive"}>{STATUS_LABEL[c.status]}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(c.at)}</TableCell>
                  <TableCell className="text-right">
                    {c.status === "in_review" && (
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" aria-label={`Approve ${p.alias}`} onClick={() => review(p.alias, tierId, true)}><Check className="h-3.5 w-3.5" /> Approve</Button>
                        <Button size="sm" variant="outline" className="h-7 gap-1 text-xs text-destructive" aria-label={`Reject ${p.alias}`} onClick={() => review(p.alias, tierId, false)}><X className="h-3.5 w-3.5" /> Reject</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {!claims.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">No claims yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
