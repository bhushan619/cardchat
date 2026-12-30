import { useState } from "react";
import { CalendarClock, ChevronDown } from "lucide-react";
import { assignedSalePlans, planLabels, type SalePlan } from "@/lib/alertsSales";
import { formatDateTime } from "@/lib/dateTime";
import { faceValueLabel } from "@/lib/cardCurrency";
import { PointsAmount } from "@/components/PointsAmount";

export default function AssignedSalesPanel({ plans, alias, agent }: { plans: SalePlan[]; alias: string; agent: string }) {
  const [open, setOpen] = useState(false);
  const assigned = assignedSalePlans(plans, alias, agent);
  return <section aria-label="Assigned sales plans" className="shrink-0 border-b bg-accent/5">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-xs font-semibold">
      <CalendarClock className="h-4 w-4 text-accent" /><span className="flex-1">Alerts & Sales · {assigned.length} assigned</span><ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <div className="max-h-72 space-y-2 overflow-y-auto px-4 pb-3">
      <p className="text-[11px] text-muted-foreground">Assigned to {agent}. Prototype only — no automatic sales or wallet changes.</p>
      {!assigned.length && <p className="text-xs text-muted-foreground">No sales plans assigned to you for this customer. Unassigned price alerts stay customer-only.</p>}
      {assigned.map(p => <article key={p.id} aria-label={`${planLabels[p.mode]} ${p.rate.card}`} className="space-y-1 rounded-lg border bg-card p-3 text-xs">
        <div className="flex justify-between gap-2"><h3 className="font-semibold">{planLabels[p.mode]}</h3><span className="text-muted-foreground">{p.status === "cancelled" ? "Cancelled" : "Waiting"}</span></div>
        <p>{p.rate.card} · {p.rate.currency} · {p.rate.format} · {faceValueLabel(p.rate.currency, p.amount)}</p>
        <p className="flex items-center gap-1">Minimum payout <PointsAmount value={p.target} /></p>
        <p>{p.mode === "target" ? "Expires" : "Scheduled"}: {formatDateTime(p.when)} · WAT (UTC+1)</p>
        <p className="text-muted-foreground">{p.authorized ? "Permission selected (prototype)" : "Authorization required"} · No card details attached</p>
      </article>)}
    </div>}
  </section>;
}
