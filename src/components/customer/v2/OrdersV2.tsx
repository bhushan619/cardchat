import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, Check, ChevronRight, Clock3, Copy, Headset, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { formatCompactPoints } from "@/components/PointsAmount";
import { Points } from "@/components/customer/sell/SellParts";
import { CardImage } from "@/components/customer/CardImage";
import { sellCardName } from "@/lib/sellFlow";
import { formatDateTime } from "@/lib/dateTime";
import {
  isActiveOrder, matchesOrderFilter, ORDER_FILTERS, orderProgress, ordersSummary, STATUS_LABEL, STATUS_ORDER, TIMELINE_STEPS,
  type CustomerVisibleStatus, type OrderFilter, type OrderView,
} from "@/lib/customerOrders";
import { formatClock, formatDuration, orderTiming } from "@/lib/orderTiming";
import { cn } from "@/lib/utils";
import { Chip, V2TopBar, v2Primary } from "./V2Kit";

const TONE: Record<CustomerVisibleStatus, { badge: string; dot: string }> = {
  order_created: { badge: "bg-warning/15 text-warning-foreground dark:text-warning", dot: "bg-warning" },
  order_processing: { badge: "bg-warning/15 text-warning-foreground dark:text-warning", dot: "bg-warning" },
  success: { badge: "bg-success/10 text-success", dot: "bg-success" },
  failed: { badge: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
};

export function OrderStatusBadge({ status }: { status: CustomerVisibleStatus }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold", TONE[status].badge)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", TONE[status].dot)} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function OrderTile({ order, size = 44 }: { order: OrderView; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-secondary font-bold" style={{ width: size, height: size }} aria-hidden="true">
      <CardImage card={order.brand === undefined ? order.title : sellCardName(order.brand)} size={size} />
    </span>
  );
}

function FormatTag({ format }: { format?: string }) {
  if (!format) return null;
  return <span className="rounded-md bg-secondary px-2 py-0.5 text-[12px] font-bold text-muted-foreground">{format}</span>;
}

/** Live processing clock for an order that is still being processed. */
function TimerChip({ order, now }: { order: OrderView; now: number }) {
  if (!order.timing || !isActiveOrder(order)) return null;
  const t = orderTiming(order.timing, now);
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-bold tabular-nums", t.overdue ? "bg-destructive/10 text-destructive" : "bg-secondary text-foreground")}>
      <Timer className="h-3.5 w-3.5" aria-hidden="true" />
      {t.overdue ? `Overdue ${formatClock(t.overdueMs)}` : `${formatClock(t.remainingMs)} left`}
    </span>
  );
}

function ProcessingTimePanel({ order, now }: { order: OrderView; now: number }) {
  if (!order.timing) return null;
  const t = orderTiming(order.timing, now);
  const target = `${order.timing.targetMinutes} minutes`;
  if (!t.ended) {
    return (
      <section aria-label="Processing time" className={cn("rounded-3xl border px-5 py-[18px]", t.overdue ? "border-destructive/30 bg-destructive/5" : "bg-card")}>
        <div className="flex items-center gap-4">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", t.overdue ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}><Timer className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p role="timer" aria-live="off" className={cn("font-heading text-[28px] font-bold leading-8 tabular-nums", t.overdue && "text-destructive")}>{formatClock(t.overdue ? t.overdueMs : t.remainingMs)}</p>
            <p className="text-[13px] font-semibold text-muted-foreground">{t.overdue ? "Overdue" : "Time left"}</p>
          </div>
        </div>
        <p className="mt-3 text-[12.5px] text-muted-foreground">Processing target: {target} · due {formatDateTime(t.dueAt)}</p>
        {t.overdue && (
          <p className="mt-2 text-[12.5px]">
            Your sale is still processing and has not been cancelled.
            {t.accruing > 0
              ? <> If it succeeds, you also get delay compensation — <b><Points value={t.accruing} /></b> so far.</>
              : " Delay compensation starts once it is far enough past the target, and is paid only if the sale succeeds."}
          </p>
        )}
      </section>
    );
  }
  return (
    <Panel title="Processing time">
      <DetailRow label="Processing target">{target}</DetailRow>
      <DetailRow label="Processing time">{formatDuration(t.durationMs)}</DetailRow>
      <DetailRow label="Time overdue">{t.overdue ? <span className="text-destructive">{formatDuration(t.overdueMs)}</span> : "On time"}</DetailRow>
      {t.overdue && order.status !== "success" && <p className="text-[12.5px] text-muted-foreground">Delay compensation applies to successful orders only.</p>}
    </Panel>
  );
}

function OrderCard({ order, now, onOpen }: { order: OrderView; now: number; onOpen: () => void }) {
  const active = isActiveOrder(order);
  const failed = order.status === "failed";
  const progress = orderProgress(order.status);
  return (
    <button type="button" aria-label={`Order ${order.id}`} onClick={onOpen} className="w-full rounded-[20px] border bg-card p-4 text-left transition-colors hover:bg-secondary/40">
      <span className="flex items-center gap-3">
        <OrderTile order={order} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="min-w-0 flex-1 text-[15px] font-semibold">{order.title} · {order.faceValue}</span>
            <OrderStatusBadge status={order.status} />
          </span>
          <span className="block break-all text-[12.5px] text-muted-foreground">{order.id}</span>
          <span className="block text-[12.5px] text-muted-foreground">{formatDateTime(order.placedAt)}</span>
        </span>
      </span>
      {active && (
        <span className="mt-3.5 block">
          <span className="flex gap-1" aria-hidden="true">
            {STATUS_ORDER.map((status, i) => (
              <span key={status} className={cn("h-1 flex-1 rounded-full", i + 1 < progress.step ? "bg-success" : i + 1 === progress.step ? "bg-warning" : "bg-border")} />
            ))}
          </span>
          <span className="mt-2 flex items-center justify-between gap-2 text-[12.5px] text-muted-foreground">
            <span>{progress.label} · step {progress.step} of {progress.total}</span>
            <TimerChip order={order} now={now} />
          </span>
        </span>
      )}
      <span className="mt-3.5 flex items-center gap-2 border-t pt-3.5">
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-medium text-muted-foreground">{failed ? "Payout" : "You get"}</span>
          <span className={cn("block text-[16px] font-semibold", failed && "text-muted-foreground")}><Points value={order.payout} /></span>
        </span>
        <FormatTag format={order.format} />
        <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
      </span>
    </button>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-3xl border bg-card px-5 py-[18px]">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[14.5px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5 text-right font-semibold">{children}</span>
    </div>
  );
}

export function OrderDetail({ order, now = Date.now(), onBack, onSupport }: { order: OrderView; now?: number; onBack: () => void; onSupport: () => void }) {
  const failed = order.status === "failed";
  const compensation = order.timing ? orderTiming(order.timing, now).compensation : 0;
  const reached = failed ? 1 : STATUS_ORDER.indexOf(order.status);
  const steps = failed
    ? [
        { title: "Order created", text: formatDateTime(order.placedAt), state: "done" },
        { title: "Order processing", text: "Your gift card was checked.", state: "done" },
        { title: "Failed", text: "No points were added to your wallet.", state: "failed" },
      ]
    : TIMELINE_STEPS.map((title, i) => ({
        title,
        text: i === 0 ? formatDateTime(order.placedAt)
          : i === 1 ? "We’re checking your gift card."
          : order.status === "success" ? `Credited to wallet${order.creditedAt ? ` · ${formatDateTime(order.creditedAt)}` : ""}` : "Points are added to your wallet after approval.",
        state: order.status === "success" || i < reached ? "done" : i === reached ? "current" : "upcoming",
      }));
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      toast.success("Order ID copied");
    } catch {
      toast.error("Could not copy the order ID");
    }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <V2TopBar title="Order details" onBack={onBack} />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-1">
        <section aria-label="Order summary" className="flex flex-col items-center gap-2.5 rounded-3xl border bg-card px-5 py-6 text-center">
          <OrderTile order={order} size={52} />
          <p className={cn("font-heading text-[26px] font-bold leading-8", failed && "text-muted-foreground")}><Points value={order.payout} /></p>
          <OrderStatusBadge status={order.status} />
          <p className="text-[14.5px] text-muted-foreground">{[order.title, order.faceValue, order.format].filter(Boolean).join(" · ")}</p>
        </section>

        <ProcessingTimePanel order={order} now={now} />

        <Panel title="Progress">
          <ol>
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3.5">
                <span className="flex flex-col items-center">
                  <span className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                    step.state === "done" && "border-success bg-success text-success-foreground",
                    step.state === "failed" && "border-destructive bg-destructive text-destructive-foreground",
                    step.state === "current" && "border-warning bg-warning/15",
                    step.state === "upcoming" && "bg-card",
                  )}>
                    {step.state === "done" && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    {step.state === "failed" && <X className="h-3.5 w-3.5" strokeWidth={3} />}
                    {step.state === "current" && <span className="h-2 w-2 rounded-full bg-warning" />}
                  </span>
                  {i < steps.length - 1 && <span className={cn("my-1.5 w-0.5 flex-1 rounded", step.state === "done" ? "bg-success" : "bg-border")} />}
                </span>
                <span className={cn("min-w-0 flex-1", i < steps.length - 1 && "pb-5")}>
                  <span className={cn("block text-[14.5px] font-semibold", step.state === "upcoming" && "text-muted-foreground")}>{step.title}</span>
                  <span className={cn("block text-[12.5px]", step.state === "failed" ? "text-destructive" : "text-muted-foreground")}>{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Payout details">
          <DetailRow label="Card value">{order.faceValue}</DetailRow>
          <DetailRow label="Card rate"><Points value={order.rate} /> <span className="font-normal text-muted-foreground">{order.rateUnit}</span></DetailRow>
          <div className="border-t pt-3">
            <DetailRow label={failed ? "Payout" : compensation > 0 ? "Sale credit" : "You get"}>
              <span className={cn("text-[16px]", failed ? "text-muted-foreground" : "text-success")}><Points value={order.payout} /></span>
            </DetailRow>
          </div>
          {compensation > 0 && (
            <>
              <DetailRow label="Delay compensation"><span className="text-success"><Points value={compensation} plus /></span></DetailRow>
              <div className="border-t pt-3">
                <DetailRow label="Total credited"><span className="text-[16px] text-success"><Points value={order.payout + compensation} /></span></DetailRow>
              </div>
            </>
          )}
        </Panel>

        <Panel title="Order info">
          <DetailRow label="Order ID">
            {order.id}
            <button type="button" aria-label="Copy order ID" onClick={copyId} className="rounded p-0.5 text-muted-foreground hover:text-foreground"><Copy className="h-4 w-4" /></button>
          </DetailRow>
          <DetailRow label="Date placed">{formatDateTime(order.placedAt)}</DetailRow>
          {order.method && <DetailRow label="Sale method">{order.method}</DetailRow>}
          {order.agentName && <DetailRow label="Agent">{order.agentName}</DetailRow>}
        </Panel>

        {failed && (
          <button type="button" onClick={onSupport} className={v2Primary}><Headset className="h-5 w-5" />Contact Support</button>
        )}
      </div>
    </div>
  );
}

const FILTER_TEXT: Record<OrderFilter, string> = { all: "All", active: "Active", success: STATUS_LABEL.success, failed: STATUS_LABEL.failed };

/** V2 My orders: summary, status chips, grouped order cards and the order detail. The filter and open order live in the URL. */
export default function OrdersV2({ orders, now, onBack, onSupport, onSell }: {
  orders: OrderView[]; now: number; onBack: () => void; onSupport: () => void; onSell: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("filter") as OrderFilter;
  const filter: OrderFilter = ORDER_FILTERS.includes(raw) ? raw : "all";
  const setParam = (key: string, value: string | null) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const open = orders.find((o) => o.id === params.get("order"));
  if (open) return <OrderDetail order={open} now={now} onBack={() => setParam("order", null)} onSupport={onSupport} />;

  const summary = ordersSummary(orders, now);
  const shown = orders.filter((o) => matchesOrderFilter(o, filter));
  const groups = [
    { title: "Active", items: shown.filter(isActiveOrder) },
    { title: "Earlier", items: shown.filter((o) => !isActiveOrder(o)) },
  ].filter((g) => g.items.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <V2TopBar title="My orders" onBack={onBack} />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pb-6 pt-1">
        <section aria-label="Order summary" className="mx-5 flex items-center gap-4 rounded-3xl border bg-card px-[18px] py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning-foreground dark:text-warning"><Clock3 className="h-[18px] w-[18px]" /></span>
            <div>
              <p className="text-[12.5px] text-muted-foreground">Active orders</p>
              <p className="text-[20px] font-bold leading-7" data-testid="active-orders">{summary.active}</p>
            </div>
          </div>
          <span className="h-10 w-px bg-border" />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success"><ArrowUpRight className="h-[18px] w-[18px]" /></span>
            <div>
              <p className="text-[12.5px] text-muted-foreground">Paid this month</p>
              <p className="text-[20px] font-bold leading-7" data-testid="paid-this-month"><Points value={formatCompactPoints(summary.paidThisMonth)} /></p>
            </div>
          </div>
        </section>

        <div className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]" role="group" aria-label="Filter orders">
          {ORDER_FILTERS.map((f) => (
            <Chip key={f} active={filter === f} onClick={() => setParam("filter", f === "all" ? null : f)}>
              {f === "active" && summary.active ? `${FILTER_TEXT[f]} · ${summary.active}` : FILTER_TEXT[f]}
            </Chip>
          ))}
        </div>

        {groups.length === 0 && (
          <div className="px-5 pt-10 text-center">
            <p className="text-[15px] text-muted-foreground">{orders.length ? "No orders match this filter" : "No orders yet"}</p>
            {!orders.length && <button type="button" onClick={onSell} className={cn(v2Primary, "mt-5")}>Sell a card</button>}
          </div>
        )}

        {groups.map((group) => (
          <section key={group.title} aria-label={`${group.title} orders`} className="px-5">
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{group.title}</h2>
            <ul className="space-y-3">
              {group.items.map((order) => (
                <li key={order.id}><OrderCard order={order} now={now} onOpen={() => setParam("order", order.id)} /></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
