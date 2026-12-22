import { useMemo, useState } from "react";
import { AlertTriangle, Check, Eye, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/dateTime";
import PointsAmount from "@/components/admin/PointsAmount";
import {
  activityEnd, claimRecords, countedOrders, creditedTotal, isEligibleParticipant, maxReward, pointsLabel, reviewClaim, rewardCost, saveRewardConfig, STATUS_LABEL, successfulCount,
  successfulTotal, tierRequirement, tierStatus, updateParticipant, useRewardState, validateConfig, type RewardConfig, type TierStatus,
} from "@/lib/newUserReward";

const TIER_STATUS_STYLE: Record<TierStatus, string> = {
  not_qualified: "bg-secondary text-muted-foreground",
  ready: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  claimed: "bg-success/10 text-success",
  in_review: "bg-warning/10 text-warning",
  rejected: "bg-destructive/10 text-destructive",
  expired: "bg-secondary text-muted-foreground",
};

/** Admin tools for the New User 7-Day Trading Reward: rules, progress, claim records and cost. */
export default function NewUserRewardAdmin({ canEdit }: { canEdit: boolean }) {
  const { config, participants } = useRewardState();
  const [draft, setDraft] = useState<RewardConfig>(config);
  const [search, setSearch] = useState("");
  const [selectedAlias, setSelectedAlias] = useState<string | null>(null);
  const now = Date.now();

  const eligible = useMemo(() => participants.filter(isEligibleParticipant), [participants]);
  const shown = eligible.filter((p) => p.alias.toLowerCase().includes(search.trim().toLowerCase()));
  const claims = useMemo(
    () => claimRecords(eligible, config).filter((r) => r.alias.toLowerCase().includes(search.trim().toLowerCase())),
    [eligible, config, search],
  );
  const pending = eligible.reduce((n, p) => n + Object.values(p.claims).filter((c) => c.status === "in_review").length, 0);
  const paidCount = eligible.reduce((n, p) => n + Object.values(p.claims).filter((c) => c.status === "claimed").length, 0);
  const activeCount = eligible.filter((p) => now < activityEnd(p, config)).length;
  const selected = eligible.find((p) => p.alias === selectedAlias);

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
          ["Active participants", activeCount.toLocaleString()],
          ["Rewards claimed", paidCount.toLocaleString()],
          ["Total reward cost", rewardCost(eligible)],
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
            <p className="text-xs text-muted-foreground">App users only (WhatsApp users excluded). Up to <PointsAmount value={maxReward(draft)} /> per new App user. Changes apply to rewards not yet claimed.</p>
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
                <TableHead>Reward progress</TableHead><TableHead className="text-right">Credited</TableHead>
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
                    <button
                      type="button"
                      aria-label={`View reward progress for ${p.alias}`}
                      onClick={() => setSelectedAlias(p.alias)}
                      className="group flex min-w-36 items-center gap-2 rounded-md py-1 text-left"
                    >
                      <span className="flex gap-1" aria-hidden="true">
                        {config.tiers.map((t) => {
                          const s = tierStatus(p, t, config, now);
                          return (
                            <span key={t.id} title={`${pointsLabel(t.reward)} · ${STATUS_LABEL[s]}`}
                              className={`h-2.5 w-4 rounded-full ${s === "claimed" ? "bg-success" : s === "ready" ? "bg-sky-400" : s === "in_review" ? "bg-warning" : s === "rejected" ? "bg-destructive" : "bg-secondary"}`} />
                          );
                        })}
                      </span>
                      <span className="text-[11px] text-muted-foreground group-hover:text-foreground">
                        {config.tiers.filter((t) => tierStatus(p, t, config, now) === "claimed").length}/{config.tiers.length} claimed
                      </span>
                      <Eye className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground" />
                    </button>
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
              {claims.map(({ id, alias, tierId, requirement, status, amount, at }) => (
                <TableRow key={id}>
                  <TableCell className="font-mono text-xs font-semibold">{alias}</TableCell>
                  <TableCell className="text-xs">{requirement}</TableCell>
                  <TableCell className="text-right text-xs font-medium"><PointsAmount value={amount} /></TableCell>
                  <TableCell className="text-xs">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${TIER_STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(at)}</TableCell>
                  <TableCell className="text-right">
                    {status === "in_review" && (
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" aria-label={`Approve ${alias}`} onClick={() => review(alias, tierId, true)}><Check className="h-3.5 w-3.5" /> Approve</Button>
                        <Button size="sm" variant="outline" className="h-7 gap-1 text-xs text-destructive" aria-label={`Reject ${alias}`} onClick={() => review(alias, tierId, false)}><X className="h-3.5 w-3.5" /> Reject</Button>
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

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelectedAlias(null); }}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Reward progress · {selected.alias}</DialogTitle>
                <DialogDescription>
                  Registered {formatDateTime(selected.registeredAt)} · Activity ends {formatDateTime(activityEnd(selected, config))}
                </DialogDescription>
              </DialogHeader>

              {selected.suspicious && (
                <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span><strong>Risk review:</strong> {selected.suspicious}. Claims stay under review until a decision is made.</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                {[
                  ["Successful total", successfulTotal(selected, config)],
                  ["Credited", creditedTotal(selected)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-[11px] text-muted-foreground">{label}</p>
                    <p className="mt-1 font-heading text-lg font-bold"><PointsAmount value={value as number} /></p>
                  </div>
                ))}
                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">Qualifying orders</p>
                  <p className="mt-1 font-heading text-lg font-bold">{successfulCount(selected, config)}</p>
                </div>
              </div>

              <section aria-label={`${selected.alias} reward tiers`}>
                <h3 className="mb-2 text-sm font-semibold">Reward tiers</h3>
                <ul className="space-y-2">
                  {config.tiers.map((tier) => {
                    const status = tierStatus(selected, tier, config, now);
                    return (
                      <li key={tier.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                        <div>
                          <p className="text-sm font-semibold"><PointsAmount value={tier.reward} /></p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{tierRequirement(tier)}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${TIER_STATUS_STYLE[status]}`}>
                          {STATUS_LABEL[status]}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-label={`${selected.alias} qualifying orders`}>
                <h3 className="mb-1 text-sm font-semibold">Qualifying orders</h3>
                <p className="mb-2 text-xs text-muted-foreground">Only successful App orders inside the activity period count.</p>
                <ul className="divide-y rounded-lg border">
                  {countedOrders(selected, config).map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                      <div>
                        <p className="font-medium text-accent">{order.id}</p>
                        <p className="mt-0.5 text-muted-foreground">{formatDateTime(order.at)}</p>
                      </div>
                      <PointsAmount value={order.amount} />
                    </li>
                  ))}
                  {!countedOrders(selected, config).length && (
                    <li className="p-5 text-center text-xs text-muted-foreground">No qualifying orders yet</li>
                  )}
                </ul>
              </section>

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setSelectedAlias(null)}>Close</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
