import { useMemo, useState } from "react";
import { AlertTriangle, Check, Eye, Search, X, Settings2, Pencil, Download, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DateTimePicker } from "@/components/ui/date-time-picker";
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
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("nurAlias") ?? "");
  const [status, setStatus] = useState(params.get("nurStatus") ?? "all");
  const [risk, setRisk] = useState(params.get("nurRisk") ?? "all");
  const [from, setFrom] = useState<Date | undefined>(() => params.get("nurFrom") ? new Date(params.get("nurFrom")!) : undefined);
  const [to, setTo] = useState<Date | undefined>(() => params.get("nurTo") ? new Date(params.get("nurTo")!) : undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<string | null>(null);
  const view = params.get("nurView") === "progress" ? "progress" : "claims";
  const pageSize = [10, 20, 50].includes(Number(params.get("nurSize"))) ? Number(params.get("nurSize")) : 10;
  const changeParams = (values: Record<string, string>) => setParams(prev => {
    const next = new URLSearchParams(prev);
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    next.delete("nurPage");
    return next;
  });
  const applySearch = () => changeParams({ nurAlias: search.trim(), nurStatus: status, nurRisk: risk, nurFrom: from?.toISOString() ?? "", nurTo: to?.toISOString() ?? "" });
  const [selectedAlias, setSelectedAlias] = useState<string | null>(null);
  const now = Date.now();

  const eligible = useMemo(() => participants.filter(isEligibleParticipant), [participants]);
  const matchesAlias = (alias: string) => alias.toLowerCase().includes((params.get("nurAlias") ?? "").toLowerCase());
  const matchesRisk = (reason?: string) => !params.get("nurRisk") || params.get("nurRisk") === "all" || (params.get("nurRisk") === "flagged" ? !!reason : !reason);
  const appliedStatus = params.get("nurStatus") ?? "all";
  const allClaims = useMemo(() => claimRecords(eligible, config), [eligible, config]);
  const shown = eligible.filter(p => matchesAlias(p.alias) && matchesRisk(p.suspicious)
    && (appliedStatus === "all" || (appliedStatus === "active" ? now < activityEnd(p, config) : appliedStatus === "ended" ? now >= activityEnd(p, config) : true))
    && (!params.get("nurFrom") || p.registeredAt >= new Date(params.get("nurFrom")!).getTime())
    && (!params.get("nurTo") || p.registeredAt <= new Date(params.get("nurTo")!).getTime()));
  const claims = allClaims.filter(r => matchesAlias(r.alias) && matchesRisk(eligible.find(p => p.alias === r.alias)?.suspicious)
    && (appliedStatus === "all" || ["active", "ended"].includes(appliedStatus) || r.status === appliedStatus));
  const pendingClaims = allClaims.filter(c => c.status === "in_review");
  const rejectedClaims = allClaims.filter(c => c.status === "rejected");
  const activeCount = eligible.filter(p => now < activityEnd(p, config)).length;
  const rowCount = view === "claims" ? claims.length : shown.length;
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
  const page = Math.min(pageCount, Math.max(1, Number(params.get("nurPage")) || 1));
  const pageClaims = claims.slice((page - 1) * pageSize, page * pageSize);
  const pageUsers = shown.slice((page - 1) * pageSize, page * pageSize);
  const exportRows = () => {
    const rows: unknown[][] = view === "claims"
      ? [["Claim", "Customer", "Tier", "Reward (points)", "Qualified total (points)", "Status", "Risk / review", "Claimed at"], ...claims.map(c => {
        const p = eligible.find(p => p.alias === c.alias)!;
        return [c.id, c.alias, c.tierId, c.amount, successfulTotal(p, config), STATUS_LABEL[c.status], p.suspicious ?? "None", formatDateTime(c.at)];
      })]
      : [["Customer", "Enrolled at", "Ends at", "Successful orders", "Successful total (points)", "Tiers claimed", "Reward paid (points)", "Risk flag", "Status"], ...shown.map(p => [p.alias, formatDateTime(p.registeredAt), formatDateTime(activityEnd(p, config)), successfulCount(p, config), successfulTotal(p, config), Object.values(p.claims).filter(c => c.status === "claimed").length, creditedTotal(p), p.suspicious ?? "None", now < activityEnd(p, config) ? "Active" : "Ended"])];
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `new_user_rewards_${view}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const selected = eligible.find((p) => p.alias === selectedAlias);

  const setTier = (id: string, field: "threshold" | "reward", value: string) =>
    setDraft((d) => ({ ...d, tiers: d.tiers.map((t) => (t.id === id ? { ...t, [field]: Number(value) } : t)) }));
  const save = () => {
    const error = validateConfig(draft);
    if (error) return toast.error(error);
    saveRewardConfig(draft);
    toast.success("Reward rules saved");
    setSettingsOpen(false);
    setEditingTier(null);
  };
  const review = (alias: string, tierId: string, approve: boolean) => {
    updateParticipant(alias, (p) => reviewClaim(p, tierId, approve, Date.now()));
    toast.success(approve ? `Reward approved and credited to ${alias}` : `Reward rejected for ${alias}`);
  };

  return (
    <div className="space-y-5 text-foreground [&_td]:px-3 [&_td]:py-3 [&_th]:h-10 [&_th]:px-3 [&_th]:text-xs">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Enrolled users", value: eligible.length, note: `${activeCount} active · App users only` },
          { label: "Total reward cost", value: rewardCost(eligible), points: true, note: `${allClaims.filter(c => c.status === "claimed").length} paid claims`, tone: "text-success" },
          { label: "Pending review", value: pendingClaims.reduce((n, c) => n + c.amount, 0), points: true, note: `${pendingClaims.length} claims`, tone: "text-warning" },
          { label: "Rejected", value: rejectedClaims.reduce((n, c) => n + c.amount, 0), points: true, note: `${rejectedClaims.length} claims`, tone: "text-destructive" },
        ].map(item => <div key={item.label} className="rounded-lg border bg-card px-4 py-3">
          <p className={`font-heading text-xl font-bold ${item.tone ?? ""}`}>{item.points ? <PointsAmount value={item.value} /> : item.value.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">{item.label}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{item.note}</p>
        </div>)}
      </div>

      <section className="rounded-xl border bg-card p-4" aria-label="Activity rules">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Users className="h-4 w-4 text-success" /><h3 className="font-heading text-sm font-semibold">Activity rules</h3>
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${config.enabled ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{config.enabled ? "Enabled" : "Disabled"}</span>
          <span className="text-muted-foreground">{config.windowDays} days after registration · App users only · Flagged claims require review</span>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Only successful App orders inside the activity period count. WhatsApp users and orders are excluded. Maximum reward: <span className="font-semibold text-success"><PointsAmount value={maxReward(config)} /></span>.</p>
        <Button size="sm" variant="outline" className="my-3 h-8 gap-2 text-xs" disabled={!canEdit} onClick={() => { setDraft(config); setSettingsOpen(true); }}><Settings2 className="h-3.5 w-3.5" />Edit Settings</Button>
        <div className="overflow-x-auto">
          <Table aria-label="Reward rules">
            <TableHeader><TableRow className="bg-muted/30"><TableHead>#</TableHead><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Requirement</TableHead><TableHead className="text-right">Reward</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{config.tiers.map((tier, i) => <TableRow key={tier.id}>
              <TableCell className="text-xs">{i + 1}</TableCell><TableCell className="whitespace-nowrap text-xs">{tier.threshold === 0 ? "NU_FIRST_TRADE" : `NU_${tier.threshold / 1000}K`}</TableCell>
              <TableCell className="whitespace-nowrap text-xs">{tier.threshold === 0 ? "First successful trade" : <>Total trades ≥ <PointsAmount value={tier.threshold} /></>}</TableCell>
              <TableCell className="whitespace-nowrap text-xs">{tier.threshold === 0 ? "First successful trade" : <>Total successful trade amount ≥ <PointsAmount value={tier.threshold} /></>}</TableCell>
              <TableCell className="text-right text-xs font-semibold"><PointsAmount value={tier.reward} /></TableCell>
              <TableCell><span className={`rounded-full px-2 py-0.5 text-[11px] ${config.enabled ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{config.enabled ? "Active" : "Inactive"}</span></TableCell>
              <TableCell><Button size="sm" variant="outline" className="h-7 gap-1 text-xs" disabled={!canEdit} aria-label={`Edit reward tier ${i + 1}`} onClick={() => { setDraft(config); setEditingTier(tier.id); }}><Pencil className="h-3 w-3" />Edit</Button></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </div>
      </section>

      <Tabs value={view} onValueChange={value => { setStatus("all"); changeParams({ nurView: value, nurStatus: "all" }); }}>
        <TabsList><TabsTrigger value="claims">Claims &amp; Review</TabsTrigger><TabsTrigger value="progress">Customer Progress</TabsTrigger></TabsList>
      </Tabs>
      <form onSubmit={e => { e.preventDefault(); applySearch(); }} className="flex flex-wrap items-center gap-2">
        <div className="relative w-52"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search customer alias" placeholder="Customer alias" className="h-9 pl-8 text-xs" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Reward status" className="h-9 w-44 text-xs"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="all">Status: All</SelectItem>{view === "claims" ? <><SelectItem value="in_review">Pending review</SelectItem><SelectItem value="claimed">Claimed</SelectItem><SelectItem value="rejected">Rejected</SelectItem></> : <><SelectItem value="active">Active</SelectItem><SelectItem value="ended">Ended</SelectItem></>}
        </SelectContent></Select>
        <Select value={risk} onValueChange={setRisk}><SelectTrigger aria-label="Risk flag" className="h-9 w-40 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Risk flag: All</SelectItem><SelectItem value="flagged">Flagged</SelectItem><SelectItem value="none">No risk flag</SelectItem></SelectContent></Select>
        {view === "progress" && <><DateTimePicker value={from} onChange={setFrom} placeholder="Enrolled from" /><DateTimePicker value={to} onChange={setTo} placeholder="Enrolled to" /></>}
        <Button type="submit" variant="outline" size="sm" className="h-9 text-xs">Search</Button>
        <Button type="button" variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setSearch(""); setStatus("all"); setRisk("all"); setFrom(undefined); setTo(undefined); changeParams({ nurAlias: "", nurStatus: "", nurRisk: "", nurFrom: "", nurTo: "" }); }}>Reset</Button>
        <Button type="button" variant="outline" size="sm" className="ml-auto h-9 gap-2 text-xs" onClick={exportRows}><Download className="h-3.5 w-3.5" />Export CSV</Button>
      </form>

      {view === "claims" ? <section aria-label="Reward claim records" className="overflow-x-auto rounded-lg border bg-card">
        <Table><TableHeader><TableRow className="bg-muted/30"><TableHead>Claim</TableHead><TableHead>Customer</TableHead><TableHead>Tier</TableHead><TableHead className="text-right">Reward</TableHead><TableHead className="text-right">Qualified with</TableHead><TableHead>Status</TableHead><TableHead>Risk / review</TableHead><TableHead>Claimed at</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
          <TableBody>{pageClaims.map(c => {
            const p = eligible.find(p => p.alias === c.alias)!;
            const tier = config.tiers.find(t => t.id === c.tierId);
            return <TableRow key={c.id}>
              <TableCell className="whitespace-nowrap text-[11px] text-muted-foreground">{c.id}</TableCell><TableCell className="font-mono text-xs font-semibold">{c.alias}</TableCell>
              <TableCell className="min-w-44 text-xs">{tier ? tier.threshold === 0 ? "NU_FIRST_TRADE" : `NU_${tier.threshold / 1000}K` : c.tierId}<p className="mt-1 text-[11px] text-muted-foreground">{c.requirement}</p></TableCell>
              <TableCell className="text-right text-xs font-semibold"><PointsAmount value={c.amount} /></TableCell><TableCell className="text-right text-xs"><PointsAmount value={successfulTotal(p, config)} /></TableCell>
              <TableCell><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ${TIER_STATUS_STYLE[c.status]}`}>{c.status === "in_review" ? "Pending review" : STATUS_LABEL[c.status]}</span></TableCell>
              <TableCell className={`min-w-48 text-xs ${p.suspicious ? "text-warning" : "text-muted-foreground"}`}>{p.suspicious ?? "None"}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(c.at)}</TableCell>
              <TableCell>{c.status === "in_review" && <div className="flex gap-1.5"><Button size="sm" className="h-7 gap-1 bg-success text-success-foreground hover:bg-success/90" disabled={!canEdit} aria-label={`Approve ${c.alias}`} onClick={() => review(c.alias, c.tierId, true)}><Check className="h-3.5 w-3.5" />Approve</Button><Button size="sm" variant="outline" className="h-7 gap-1" disabled={!canEdit} aria-label={`Reject ${c.alias}`} onClick={() => review(c.alias, c.tierId, false)}><X className="h-3.5 w-3.5" />Reject</Button></div>}</TableCell>
            </TableRow>;
          })}{!claims.length && <TableRow><TableCell colSpan={9} className="py-8 text-center text-xs text-muted-foreground">No claims found</TableCell></TableRow>}</TableBody>
        </Table>
      </section> : <section aria-label="User transaction progress" className="overflow-x-auto rounded-lg border bg-card">
        <Table><TableHeader><TableRow className="bg-muted/30"><TableHead>Customer</TableHead><TableHead>Enrolled at</TableHead><TableHead>Ends at</TableHead><TableHead className="text-right">Successful orders</TableHead><TableHead className="text-right">Successful trade total</TableHead><TableHead>Tiers claimed</TableHead><TableHead className="text-right">Reward paid</TableHead><TableHead>Risk flag</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{pageUsers.map(p => <TableRow key={p.alias}>
            <TableCell className="font-mono text-xs font-semibold">{p.alias}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(p.registeredAt)}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(activityEnd(p, config))}</TableCell>
            <TableCell className="text-right text-xs">{successfulCount(p, config)}</TableCell><TableCell className="text-right text-xs"><PointsAmount value={successfulTotal(p, config)} /></TableCell>
            <TableCell><button type="button" aria-label={`View reward progress for ${p.alias}`} onClick={() => setSelectedAlias(p.alias)} className="flex items-center gap-2 whitespace-nowrap text-xs">{Object.values(p.claims).filter(c => c.status === "claimed").length} / {config.tiers.length}<Eye className="h-3.5 w-3.5 text-muted-foreground" /></button></TableCell>
            <TableCell className="text-right text-xs"><PointsAmount value={creditedTotal(p)} /></TableCell><TableCell className={`min-w-48 text-xs ${p.suspicious ? "text-warning" : "text-muted-foreground"}`}>{p.suspicious ?? "None"}</TableCell><TableCell><span className={`rounded-full px-2 py-0.5 text-[11px] ${now < activityEnd(p, config) ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{now < activityEnd(p, config) ? "Active" : "Ended"}</span></TableCell>
          </TableRow>)}{!shown.length && <TableRow><TableCell colSpan={9} className="py-8 text-center text-xs text-muted-foreground">No customers found</TableCell></TableRow>}</TableBody>
        </Table>
      </section>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-xs text-muted-foreground">{rowCount ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, rowCount)} of ${rowCount}` : "0 records"}</span>
        <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Previous reward page" disabled={page <= 1} onClick={() => setParams(prev => { const n = new URLSearchParams(prev); n.set("nurPage", String(page - 1)); return n; })}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="rounded-md border px-3 py-1 text-xs text-success">Page {page} of {pageCount}</span>
        <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Next reward page" disabled={page >= pageCount} onClick={() => setParams(prev => { const n = new URLSearchParams(prev); n.set("nurPage", String(page + 1)); return n; })}><ChevronRight className="h-4 w-4" /></Button>
        <Select value={String(pageSize)} onValueChange={size => changeParams({ nurSize: size })}><SelectTrigger aria-label="Reward rows per page" className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger><SelectContent>{[10, 20, 50].map(size => <SelectItem key={size} value={String(size)}>{size} / page</SelectItem>)}</SelectContent></Select>
      </div>

      <Dialog open={settingsOpen || !!editingTier} onOpenChange={open => { if (!open) { setSettingsOpen(false); setEditingTier(null); } }}>
        <DialogContent><DialogHeader><DialogTitle>{editingTier ? "Edit reward tier" : "Edit activity settings"}</DialogTitle><DialogDescription>App-only reward rules. Changes apply to rewards not yet claimed.</DialogDescription></DialogHeader>
          {settingsOpen ? <div className="space-y-4"><div className="flex items-center justify-between"><Label htmlFor="nur-enabled">Activity enabled</Label><Switch id="nur-enabled" checked={draft.enabled} onCheckedChange={enabled => setDraft(d => ({ ...d, enabled }))} /></div><Label htmlFor="nur-days">Days after registration</Label><Input id="nur-days" type="number" min={1} max={90} value={draft.windowDays} onChange={e => setDraft(d => ({ ...d, windowDays: Number(e.target.value) }))} /></div> : draft.tiers.filter(t => t.id === editingTier).map(t => <div key={t.id} className="space-y-3">{t.threshold === 0 ? <p className="text-sm">First successful trade (any amount)</p> : <><Label htmlFor={`nur-th-${t.id}`}>Total successful trade amount (points)</Label><Input id={`nur-th-${t.id}`} type="number" value={t.threshold} onChange={e => setTier(t.id, "threshold", e.target.value)} /></>}<Label htmlFor={`nur-rw-${t.id}`}>Reward (points)</Label><Input id={`nur-rw-${t.id}`} type="number" value={t.reward} onChange={e => setTier(t.id, "reward", e.target.value)} /></div>)}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => { setSettingsOpen(false); setEditingTier(null); }}>Cancel</Button><Button onClick={save}>Save rules</Button></div>
        </DialogContent>
      </Dialog>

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
