import { useState } from "react";
import { Bell, CalendarClock, Check, ChevronLeft, Clock, Target } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CardImage } from "@/components/customer/CardImage";
import { PointsAmount } from "@/components/PointsAmount";
import { formatDateTime } from "@/lib/dateTime";
import { faceValueLabel } from "@/lib/cardCurrency";
import type { HomeRate } from "@/lib/customerRateCatalog";
import { loadSalePlans, saveSalePlans, planError, planLabels, planningAgents, type PlanMode, type SalePlan } from "@/lib/alertsSales";

import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
const agents = planningAgents;
export default function AlertsSalesSheet({ rate, amount, agent = "", onClose }: { rate: HomeRate; amount: number; agent?: string; onClose: () => void }) {
  const [mode, setMode] = useState<PlanMode>(agent ? "target" : "alert");
  const [selectedRate, setSelectedRate] = useState(rate);
  const [selectedAmount, setSelectedAmount] = useState(amount);
  const [target, setTarget] = useState(String(Math.ceil(rate.rate * amount)));
  const [selectedAgent, setSelectedAgent] = useState(agent);
  const [when, setWhen] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [plans, setPlans] = useState(loadSalePlans);
  const [view, setView] = useState<"form" | "list">("form");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const update = (next: SalePlan[]) => { setPlans(next); saveSalePlans(next); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const invalid = planError(mode, selectedAmount, Number(target), selectedAgent, when);
    if (invalid) { setError(invalid); return; }
    const record: SalePlan = { id: editing ?? crypto.randomUUID(), customerAlias: CURRENT_CUSTOMER_ALIAS, mode, rate: selectedRate, amount: selectedAmount, target: Number(target), agent: mode === "alert" ? "" : selectedAgent, when: mode === "alert" ? "" : when, authorized: mode !== "alert" && authorized, status: "waiting" };
    update([record, ...plans.filter(p => p.id !== record.id)]); setSaved(true); setEditing(null); setView("list"); setError(null);
  };
  const edit = (p: SalePlan) => { setMode(p.mode); setSelectedRate(p.rate); setSelectedAmount(p.amount); setTarget(String(p.target)); setSelectedAgent(p.agent); setWhen(p.when); setAuthorized(p.authorized); setEditing(p.id); setError(null); setView("form"); };
  const create = () => { setSelectedRate(rate); setSelectedAmount(amount); setTarget(String(Math.ceil(rate.rate * amount))); setSelectedAgent(agent); setWhen(""); setAuthorized(false); setEditing(null); setSaved(false); setError(null); setView("form"); };
  return <Dialog open onOpenChange={open => !open && onClose()}><DialogContent className="v2-home-sheet !max-h-[92dvh] overflow-y-auto">
    <div className="mx-auto -mt-2 h-1.5 w-10 rounded-full bg-border" />
    <DialogTitle className="pr-8 text-xl">{view === "list" ? "My Alerts & Sales" : "Alerts & Sales"}</DialogTitle>
    <DialogDescription>Prototype only — no real notifications, agent delivery, sales or wallet changes.</DialogDescription>
    {view === "form" ? <>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Planning type">
        {(["alert", "target", "timed"] as PlanMode[]).map(m => { const Icon = m === "alert" ? Bell : m === "target" ? Target : CalendarClock; return <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(null); }} className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[11px] font-semibold ${mode === m ? "bg-card text-accent shadow-sm" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{planLabels[m]}</button>; })}
      </div>
      <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
        <CardImage card={selectedRate.card} size={44} /><div className="min-w-0 flex-1"><p className="font-heading font-bold">{selectedRate.card}</p><p className="text-xs text-muted-foreground">{selectedRate.currency} · {selectedRate.format} · {faceValueLabel(selectedRate.currency, selectedAmount)}</p><p className="mt-1 flex flex-wrap items-center gap-1 text-xs">Current payout <PointsAmount value={selectedRate.rate * selectedAmount} className="font-heading font-bold text-accent" /></p></div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">{mode === "alert" ? "Notify me when I can get" : "Minimum payout"}<span className="mt-2 flex items-center gap-2 rounded-xl border px-3"><Target className="h-4 w-4 text-accent" /><Input aria-label={mode === "alert" ? "Target payout" : "Minimum payout"} type="number" min="0.01" step="any" required value={target} onChange={e => setTarget(e.target.value)} className="h-12 border-0 px-0 font-heading text-xl font-bold shadow-none" /><span className="text-xs text-muted-foreground">points</span></span></label>
        {mode !== "alert" && <>
          <div><label className="mb-2 block text-sm font-medium" htmlFor="planned-agent">Assigned agent</label><Select value={selectedAgent} onValueChange={value => { setSelectedAgent(value); setAuthorized(false); }}><SelectTrigger id="planned-agent" aria-label="Assigned agent" className="h-12 rounded-xl"><SelectValue placeholder="Choose an agent" /></SelectTrigger><SelectContent>{[...new Set([...agents, ...(agent ? [agent] : [])])].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select></div>
          <label className="block text-sm font-medium">{mode === "target" ? "Expires at" : "Sell on"}<Input aria-label={mode === "target" ? "Expiration time" : "Sale time"} type="datetime-local" required value={when} onChange={e => setWhen(e.target.value)} className="mt-2 h-12 rounded-xl" /><span className="mt-1 block text-xs text-muted-foreground">West Africa Time (UTC+1)</span></label>
          <div className="rounded-xl border p-3"><p className="mb-3 text-xs text-muted-foreground">Card details are not attached. An agent would request them before processing.</p><div className="flex items-center justify-between gap-3"><label htmlFor="plan-access" className="text-sm">Allow {selectedAgent || "selected agent"} to view card details</label><Switch id="plan-access" checked={authorized} onCheckedChange={setAuthorized} disabled={!selectedAgent} /></div><p className="mt-2 text-[11px] text-muted-foreground">Prototype permission only; nothing is shared.</p></div>
        </>}
        <p className="rounded-xl bg-accent/5 p-3 text-xs leading-relaxed text-muted-foreground">{mode === "alert" ? "A price alert is one-time only. It does not sell your card." : mode === "target" ? "A target sale waits for the minimum payout before its expiry." : "At the scheduled time, an unavailable or below-target quote requires your confirmation."}</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="submit" className="v2-home-primary">{editing ? "Save changes" : mode === "alert" ? "Set Price Alert" : mode === "target" ? "Set Target Sale" : "Schedule Sale"}</button>
      </form>
      <button type="button" onClick={() => { setSaved(false); setView("list"); }} className="min-h-11 text-sm font-semibold text-accent">My Alerts & Sales{plans.length ? ` (${plans.length})` : ""}</button>
    </> : <>
      {saved && <p role="status" className="flex items-center gap-2 rounded-xl bg-accent/10 p-3 text-sm text-accent"><Check className="h-4 w-4" />Saved in this prototype session.</p>}
      {!plans.length && <p className="py-8 text-center text-sm text-muted-foreground">No alerts or scheduled sales yet.</p>}
      {plans.map(p => <article key={p.id} aria-label={`${planLabels[p.mode]} ${p.rate.card}`} className="space-y-3 rounded-2xl border p-4"><div className="flex items-center gap-3"><CardImage card={p.rate.card} size={36} /><div className="flex-1"><h3 className="font-heading font-bold">{planLabels[p.mode]}</h3><p className="text-xs text-muted-foreground">{p.rate.card} · {p.rate.currency} · {p.rate.format} · {faceValueLabel(p.rate.currency, p.amount)}</p></div><span className="rounded-full bg-muted px-2 py-1 text-[11px]">{p.status === "cancelled" ? "Cancelled" : "Waiting"}</span></div><p className="flex items-center gap-1 text-sm">{p.mode === "alert" ? "Target payout" : "Minimum payout"}<PointsAmount value={p.target} className="font-heading font-bold" /></p>{p.agent && <p className="text-xs text-muted-foreground">Agent: {p.agent} · {p.authorized ? "Permission selected (prototype)" : "Authorization required"}</p>}{p.when && <p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{p.mode === "target" ? "Expires" : "Scheduled"}: {formatDateTime(p.when)} · WAT (UTC+1)</p>}{p.status === "waiting" && <div className="flex gap-2"><button type="button" onClick={() => edit(p)} className="min-h-10 flex-1 rounded-lg border text-sm font-semibold">Edit</button><button type="button" onClick={() => { update(plans.map(item => item.id === p.id ? { ...item, status: "cancelled" } : item)); setSaved(false); }} className="min-h-10 flex-1 rounded-lg border text-sm text-destructive">Cancel {p.mode === "alert" ? "alert" : "sale"}</button></div>}</article>)}
      <button type="button" onClick={create} className="v2-home-primary">Create another</button><button type="button" onClick={onClose} className="flex min-h-11 items-center justify-center gap-1 text-sm font-semibold"><ChevronLeft className="h-4 w-4" />Back to {agent ? "agent selection" : "quote"}</button>
    </>}
  </DialogContent></Dialog>;
}
