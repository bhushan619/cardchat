import { useSearchParams } from "react-router-dom";
import { Eraser, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { PointsAmount } from "@/components/PointsAmount";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/dateTime";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { ROLE_AGENT_NAME } from "@/lib/newCustomerOutreach";
import {
  CREDIT_STATUS_LABEL, TIMED_STATUS_LABEL, canReviewAllProcessing, filterProcessingRows, formatClock, formatDuration, processingRow, processingSummary,
  useNow, useOrderTiming, type CreditStatus, type ProcessingRow, type TimedStatus,
} from "@/lib/orderTiming";

const PARAMS = ["q", "agent", "method", "status", "overdue", "from", "to", "review"];
const STATUS_STYLE: Record<TimedStatus, string> = { processing: "bg-warning/15 text-warning", success: "bg-accent/15 text-accent", failed: "bg-destructive/10 text-destructive", cancelled: "bg-muted text-muted-foreground" };
const CREDIT_STYLE: Record<CreditStatus, string> = { not_eligible: "text-muted-foreground", pending: "text-warning", credited: "text-accent", failed: "text-destructive" };
const pill = "inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold";
const time = (value: string | null) => { const n = value ? Date.parse(value) : NaN; return Number.isNaN(n) ? undefined : n; };

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-3 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{children}</dd></div>;
}

/** Orders → Processing Times: how long each order took against its target, and the delay compensation owed. */
export default function ProcessingTimes() {
  const { role } = useAdminRole();
  const { records } = useOrderTiming();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const set = (changes: Record<string, string | null>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    return next;
  }, { replace: true });

  const me = ROLE_AGENT_NAME[role] ?? "";
  const all = canReviewAllProcessing(role);
  const visible = records.filter((r) => all || r.agent === me).map((r) => processingRow(r, now));
  const agents = [...new Set(visible.map((r) => r.agent).filter(Boolean))] as string[];
  const rows = filterProcessingRows(visible, {
    q: params.get("q") ?? "", agent: params.get("agent") ?? "all", method: params.get("method") ?? "all", status: params.get("status") ?? "all",
    overdueOnly: params.get("overdue") === "1", from: time(params.get("from")), to: time(params.get("to")),
  }).sort((a, b) => b.createdAt - a.createdAt);
  const summary = processingSummary(rows);
  const review: ProcessingRow | undefined = visible.find((r) => r.orderId === params.get("review"));
  const date = (key: string) => { const t = time(params.get(key)); return t == null ? undefined : new Date(t); };
  const cards: { label: string; value: React.ReactNode }[] = [
    { label: "Total orders", value: summary.total },
    { label: "Overdue orders", value: summary.overdue },
    { label: "Compensated orders", value: summary.compensated },
    { label: "Total compensation", value: <PointsAmount value={summary.totalCompensation} /> },
  ];

  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">{all ? "Every order measured against its processing target." : `Your orders only (${me}).`} Dates filter on when the order was created.</p>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="font-heading text-2xl font-bold" data-testid={`pt-${c.label.toLowerCase().replace(/ /g, "-")}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search processing times" placeholder="Search by order ID, customer..." className="pl-10" value={params.get("q") ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {all && (
          <Select value={params.get("agent") ?? "all"} onValueChange={(v) => set({ agent: v === "all" ? null : v })}>
            <SelectTrigger className="w-40" aria-label="Filter by agent"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All agents</SelectItem>
              {agents.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              <SelectItem value="none">No agent (self-service)</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Select value={params.get("method") ?? "all"} onValueChange={(v) => set({ method: v === "all" ? null : v })}>
          <SelectTrigger className="w-40" aria-label="Filter by method"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All methods</SelectItem>
            <SelectItem value="agent">Agent-assisted</SelectItem>
            <SelectItem value="self">Self-service</SelectItem>
          </SelectContent>
        </Select>
        <Select value={params.get("status") ?? "all"} onValueChange={(v) => set({ status: v === "all" ? null : v })}>
          <SelectTrigger className="w-40" aria-label="Filter by final status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(Object.keys(TIMED_STATUS_LABEL) as TimedStatus[]).map((s) => <SelectItem key={s} value={s}>{TIMED_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <DateTimePicker value={date("from")} onChange={(d) => set({ from: d ? d.toISOString() : null })} placeholder="Created from" />
        <DateTimePicker value={date("to")} onChange={(d) => set({ to: d ? d.toISOString() : null })} placeholder="Created to" />
        <div className="flex items-center gap-2">
          <Switch id="pt-overdue" checked={params.get("overdue") === "1"} onCheckedChange={(v) => set({ overdue: v ? "1" : null })} />
          <Label htmlFor="pt-overdue" className="text-xs">Overdue only</Label>
        </div>
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => set(Object.fromEntries(PARAMS.map((p) => [p, null])))}><Eraser className="h-4 w-4" />Clear</Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {["Order / Method", "Agent", "Created / Ended", "Duration", "Overdue", "Rule", "Final status", "Compensation"].map((h) => <TableHead key={h} className="whitespace-nowrap text-xs font-semibold">{h}</TableHead>)}
              <TableHead className="text-right text-xs font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">No orders match these filters.</TableCell></TableRow>}
            {rows.map((r) => (
              <TableRow key={r.orderId}>
                <TableCell>
                  <p className="whitespace-nowrap font-mono text-sm font-semibold">{r.orderId}</p>
                  <p className="whitespace-nowrap text-[11px] text-muted-foreground">{r.method === "agent" ? "Agent-assisted" : "Self-service"} · {r.customer}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{r.agent ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  <p>{formatDateTime(r.createdAt)}</p>
                  <p>{r.ended ? formatDateTime(r.endedAt) : "In progress"}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs tabular-nums">{r.ended ? formatDuration(r.durationMs) : formatClock(r.durationMs)}</TableCell>
                <TableCell className={cn("whitespace-nowrap text-xs tabular-nums", r.overdue && "font-semibold text-destructive")}>{!r.overdue ? "On time" : r.ended ? formatDuration(r.overdueMs) : formatClock(r.overdueMs)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">v{r.ruleVersion} · {r.targetMinutes} min</TableCell>
                <TableCell><span className={cn(pill, STATUS_STYLE[r.status])}>{TIMED_STATUS_LABEL[r.status]}</span></TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {r.compensation > 0 ? <PointsAmount value={r.compensation} className="font-semibold" /> : "—"}
                  <p className={cn("text-[11px]", CREDIT_STYLE[r.creditStatus])}>{CREDIT_STATUS_LABEL[r.creditStatus]}</p>
                </TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => set({ review: r.orderId })} aria-label={`Review ${r.orderId}`}>Review</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{rows.length} order{rows.length === 1 ? "" : "s"}</p>
        <p className="text-[11px] text-muted-foreground">Prototype: sample orders only. Compensation is simulated and no wallet is credited.</p>
      </div>

      <Dialog open={!!review} onOpenChange={(open) => !open && set({ review: null })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Processing review {review?.orderId}</DialogTitle>
            <DialogDescription>{review ? `${review.method === "agent" ? "Agent-assisted" : "Self-service"} · customer ${review.customer}` : ""}</DialogDescription>
          </DialogHeader>
          {review && (
            <dl className="space-y-2.5">
              <Detail label="Final status"><span className={cn(pill, STATUS_STYLE[review.status])}>{TIMED_STATUS_LABEL[review.status]}</span></Detail>
              <Detail label="Agent at completion">{review.agent ?? "None (self-service)"}</Detail>
              {review.previousAgents?.length ? <Detail label="Earlier agents">{review.previousAgents.join(", ")} (timer not restarted)</Detail> : null}
              <Detail label="Created">{formatDateTime(review.createdAt)}</Detail>
              <Detail label="Due">{formatDateTime(review.dueAt)}</Detail>
              <Detail label="Ended">{review.ended ? formatDateTime(review.endedAt) : "In progress"}</Detail>
              <Detail label="Rule applied">Version {review.ruleVersion} · {review.targetMinutes}-minute target</Detail>
              <Detail label="Total processing time">{formatClock(review.durationMs)} (mm:ss)</Detail>
              <Detail label="Time overdue">{review.overdue ? `${formatClock(review.overdueMs)} (mm:ss)` : "On time"}</Detail>
              <Detail label="Compensation level reached">{review.tierMinutes ? `${review.tierMinutes} minutes overdue` : "None"}</Detail>
              <Detail label="Compensation">{review.compensation > 0 ? <PointsAmount value={review.compensation} /> : "—"} · {CREDIT_STATUS_LABEL[review.creditStatus]}</Detail>
              {review.overdue && review.compensation === 0 && (
                <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                  {review.status === "processing" ? "Compensation is decided when the order ends." : review.status !== "success" ? "Overdue, but only successful orders are compensated." : "Overdue by less than the first compensation level."}
                </p>
              )}
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
