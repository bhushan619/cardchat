import { useState, type ReactNode } from "react";
import { ChevronDown, ShoppingBag } from "lucide-react";
import { PointsAmount } from "@/components/PointsAmount";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSellOrders } from "@/hooks/useSellOrders";
import { formatDateTime } from "@/lib/dateTime";
import { formatClock, formatDuration, getTimingSettings, orderTiming, useNow } from "@/lib/orderTiming";
import {
  brandName, currencyName, faceLabel, formatName, selfServiceOrders, sellOrderEndedAt, sellOrderStatus, SELL_FAILURE_REASONS, SELF_SERVICE_ALIAS,
  type SellOrder,
} from "@/lib/sellFlow";
import { cn } from "@/lib/utils";
import OrderBuyerDetails, { BuyerSummary } from "./OrderBuyerDetails";
import { useOrderBuyers } from "@/lib/orderBuyers";

type Simulate = (id: string, action: "success" | "failed" | "timeout", reason?: string) => void;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{children}</span></div>;
}

export function selfServiceStatusLabel(order: SellOrder, now: number) {
  const status = sellOrderStatus(order, now);
  const rules = getTimingSettings().rules;
  const timing = orderTiming({ createdAt: order.submittedAt, endedAt: sellOrderEndedAt(order, now), status, targetMinutes: rules.targetMinutes, tiers: rules.tiers }, now);
  const label = status === "success" ? "Success" : status === "failed" ? "Failed" : timing.overdue ? "Timed out" : "Processing";
  return { status, timing, label, targetMinutes: rules.targetMinutes };
}

const badgeTone = { Success: "bg-success/10 text-success", Failed: "bg-destructive/10 text-destructive", "Timed out": "bg-warning/10 text-warning", Processing: "bg-accent/10 text-accent" };

export function SelfServiceStatusBadge({ order, now }: { order: SellOrder; now: number }) {
  const { label } = selfServiceStatusLabel(order, now);
  return <span className={cn("status-badge", badgeTone[label])}>{label}</span>;
}

/** Details of one self-service order with the prototype outcome controls, shared by Orders and the customer's chat. */
export function SelfServiceOrderDetails({ order, now, onSimulate }: { order: SellOrder; now: number; onSimulate: Simulate }) {
  const buyers = useOrderBuyers();
  const [reason, setReason] = useState<string>(SELL_FAILURE_REASONS[0]);
  const { status, timing, label, targetMinutes } = selfServiceStatusLabel(order, now);
  const processing = status === "processing";
  return (
    <section aria-label={`Self-service order ${order.id}`} className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.45fr_1fr]">
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <p className="text-sm font-semibold">Product Information</p>
          <Row label="Customer">{SELF_SERVICE_ALIAS}</Row>
          <Row label="Sale method">Self-service</Row>
          <Row label="Card">{brandName(order)} · {formatName(order)} · {currencyName(order)}</Row>
          <Row label="Card value">{faceLabel(order)}</Row>
          <Row label="Card rate"><PointsAmount value={order.rate} iconClassName="h-3 w-3" /></Row>
          <Row label={status === "success" ? "Sale credit" : "Estimated credit"}><PointsAmount value={order.total} iconClassName="h-3 w-3" /></Row>
        </section>
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <p className="text-sm font-semibold">Order Information</p>
          <Row label="Order number">{order.id}</Row>
          <Row label="Status"><span className={cn("status-badge", badgeTone[label])}>{label}</span></Row>
          <Row label="Created">{formatDateTime(order.submittedAt)}</Row>
          <Row label="Processing target">{targetMinutes} minutes</Row>
          <Row label="Due by">{formatDateTime(timing.dueAt)}</Row>
          {processing
            ? <Row label={timing.overdue ? "Overdue by" : "Time left"}><span role="timer" aria-live="off" className={cn("tabular-nums", timing.overdue && "text-warning")}>{formatClock(timing.overdue ? timing.overdueMs : timing.remainingMs)}</span></Row>
            : <Row label="Processing time">{formatDuration(timing.durationMs)}{timing.overdue ? ` · ${formatDuration(timing.overdueMs)} overdue` : " · on time"}</Row>}
          {status === "success" && timing.compensation > 0 && <Row label="Delay compensation"><PointsAmount value={timing.compensation} plus iconClassName="h-3 w-3" /></Row>}
          {status === "failed" && <Row label="Failure reason">{order.outcome?.reason ?? "Not recorded"}</Row>}
          {order.help && <Row label="Customer message">Sent to {order.help.agent} · {formatDateTime(order.help.at)}</Row>}
        </section>
        <OrderBuyerDetails buyer={buyers[order.id]} />
      </div>
      <p className="text-xs text-muted-foreground">Card photos and codes are not kept in this prototype. No wallet is credited.</p>
      {processing && (
        <div role="group" aria-label="Simulate outcome" className="space-y-3 rounded-lg border border-dashed p-3">
          <p className="text-xs font-semibold">Simulate outcome <span className="font-normal text-muted-foreground">· prototype only</span></p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => onSimulate(order.id, "success")}>Mark successful</Button>
            <Button size="sm" variant="outline" disabled={timing.overdue} onClick={() => onSimulate(order.id, "timeout")}>Simulate timeout</Button>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger aria-label="Failure reason" className="h-9 w-56"><SelectValue /></SelectTrigger>
              <SelectContent>{SELL_FAILURE_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Button size="sm" variant="destructive" onClick={() => onSimulate(order.id, "failed", reason)}>Mark failed</Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Self-service orders of the customer whose chat is open, each with its details. */
export default function SelfServiceOrdersPanel({ alias }: { alias: string }) {
  const { orders, simulate } = useSellOrders();
  const buyers = useOrderBuyers();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const own = alias === SELF_SERVICE_ALIAS ? selfServiceOrders(orders) : [];
  const viewed = own.find((o) => o.id === viewId);
  if (alias !== SELF_SERVICE_ALIAS) return null;
  return (
    <section aria-label="Self-service orders" className="shrink-0 border-b bg-primary/5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-xs font-semibold">
        <ShoppingBag className="h-4 w-4 text-primary" /><span className="flex-1">Self-service orders · {own.length}</span><ChevronDown className={cn("h-4 w-4", open && "rotate-180")} />
      </button>
      {open && (
        <div className="max-h-72 space-y-2 overflow-y-auto px-4 pb-3">
          {!own.length && <p className="text-xs text-muted-foreground">This customer has not placed a self-service order in this session.</p>}
          {own.map((o) => (
            <article key={o.id} aria-label={`Order ${o.id}`} className="space-y-3 rounded-lg border bg-card p-3 text-xs">
              <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-semibold">{brandName(o)} · {faceLabel(o)} · {formatName(o)}</p>
                <p className="text-muted-foreground">{o.id} · {formatDateTime(o.submittedAt)}</p>
                {o.help && <p className="text-warning">Customer messaged {o.help.agent} about this order</p>}
              </div>
              <SelfServiceStatusBadge order={o} now={now} />
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setViewId(o.id)}>View details</Button>
              </div>
              <BuyerSummary orderId={o.id} buyer={buyers[o.id]} />
            </article>
          ))}
        </div>
      )}
      <Dialog open={!!viewed} onOpenChange={(next) => !next && setViewId(null)}>
        <DialogContent className="max-w-6xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order details</DialogTitle>
            <DialogDescription>Self-service order placed by {alias} without an agent.</DialogDescription>
          </DialogHeader>
          {viewed && <SelfServiceOrderDetails order={viewed} now={now} onSimulate={simulate} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Session-only counterpart of the customer's order-help message, with admin-only buyer data. */
export function SelfServiceFollowUpMessages({ alias }: { alias: string }) {
  const { orders, simulate } = useSellOrders();
  const buyers = useOrderBuyers();
  const now = useNow();
  const [viewId, setViewId] = useState<string | null>(null);
  const own = alias === SELF_SERVICE_ALIAS ? selfServiceOrders(orders).filter((o) => o.help) : [];
  const viewed = own.find((o) => o.id === viewId);
  if (!own.length) return null;
  return <>
    {own.map((order) => <article key={order.id} aria-label={`Customer order follow-up ${order.id}`} className="max-w-lg space-y-3 rounded-2xl rounded-bl-sm border border-primary/30 bg-primary/5 p-4">
      <p className="text-xs font-semibold text-primary">{alias} · sent to {order.help.agent}</p>
      <p className="text-sm font-semibold">My order is taking longer than expected</p>
      <p className="text-sm">{brandName(order)} · {formatName(order)} · {faceLabel(order)}</p>
      <p className="flex items-center gap-2 text-sm">Estimated credit · <PointsAmount value={order.total} iconClassName="h-3 w-3" /></p>
      <BuyerSummary orderId={order.id} buyer={buyers[order.id]} />
      <div className="flex items-center justify-between gap-3"><p className="text-[10px] text-muted-foreground">Sent from Order Details · {formatDateTime(order.help.at)}</p><Button size="sm" variant="outline" onClick={() => setViewId(order.id)}>Open order</Button></div>
      <p className="text-[10px] text-muted-foreground">Session simulation · buyer details are visible only in admin.</p>
    </article>)}
    <Dialog open={!!viewed} onOpenChange={(open) => !open && setViewId(null)}><DialogContent className="max-w-6xl max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Order details</DialogTitle><DialogDescription>Customer follow-up for self-service order {viewId}.</DialogDescription></DialogHeader>{viewed && <SelfServiceOrderDetails order={viewed} now={now} onSimulate={simulate} />}</DialogContent></Dialog>
  </>;
}
