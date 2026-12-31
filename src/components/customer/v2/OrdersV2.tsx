import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, Check, ChevronRight, Clock3, Copy, Headset, MessageCircle, Timer, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { formatCompactPoints } from "@/components/PointsAmount";
import { Points, TopBar } from "@/components/customer/sell/SellParts";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { customerContacts } from "@/data/mock";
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
import { AgentHelpSheet } from "@/components/customer/CardUnavailable";
import ContactSupportSheet from "@/components/customer/ContactSupport";

export type OrderSimulation = "success" | "failed" | "timeout";
type OrderActions = {
  /** Prototype controls for a session sale that is still processing. */
  onSimulate?: (orderId: string, action: OrderSimulation) => void;
  /** Called when the customer messages an agent about a delayed session sale. */
  onHelp?: (orderId: string, agent: string) => void;
};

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

function LegacyOrderDetail({ order, now = Date.now(), onBack, onSupport }: { order: OrderView; now?: number; onBack: () => void; onSupport: () => void }) {
  const failed = order.status === "failed";
  const compensation = order.timing ? orderTiming(order.timing, now).compensation : 0;
  const reached = failed ? 1 : STATUS_ORDER.indexOf(order.status);
  const steps = failed
    ? [
        { title: "Order created", text: formatDateTime(order.placedAt), state: "done" },
        { title: "Order processing", text: "Your gift card was checked.", state: "done" },
        { title: "Failed", text: `${order.failureReason ? `${order.failureReason}. ` : ""}No points were added to your wallet.`, state: "failed" },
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

/** Reference layout shared by My orders and the calculator-led sale flow. */
export function OrderDetail({ order, now = Date.now(), onBack, onOrders, onSimulate, onHelp }: {
  order: OrderView; now?: number; onBack: () => void; onOrders?: () => void;
} & OrderActions) {
  const { navigate } = useCustomerNavigation();
  const [viewOrder, setViewOrder] = useState(false);
  const [agentSheet, setAgentSheet] = useState(false);
  const [supportSheet, setSupportSheet] = useState(false);
  const support = supportSheet ? <ContactSupportSheet orderId={order.id} onClose={() => setSupportSheet(false)} /> : null;
  if (order.status === "failed" || viewOrder) return <>
    <LegacyOrderDetail order={order} now={now} onBack={viewOrder ? () => setViewOrder(false) : onBack} onSupport={() => setSupportSheet(true)} />
    {support}
  </>;
  const done = order.status === "success";
  const timing = order.timing ? orderTiming(order.timing, now) : null;
  const overdue = timing?.overdue ?? false;
  const compensation = timing?.compensation ?? 0;
  const agent = order.agentName ? customerContacts.find(a => a.name.toLowerCase().replace(/^agent\s+/, "") === order.agentName!.toLowerCase().replace(/^agent\s+/, "")) : undefined;
  // A delayed order without an agent lets the customer pick one and sends them the order details.
  const canMessageAgent = !done && overdue && !order.agentName && !!timing;
  const chat = () => agent ? navigate("/customer/chat", { state: { chatId: String(agent.id) } }) : canMessageAgent ? setAgentSheet(true) : setSupportSheet(true);
  const messageAgent = (name: string) => {
    if (!timing) return;
    if (order.sellOrderId) onHelp?.(order.sellOrderId, name);
    navigate("/customer/chat", { state: { v2Agent: name, v2Order: { id: order.id, title: order.title, faceValue: order.faceValue, format: order.format, payout: order.payout, placedAt: order.placedAt, dueAt: timing.dueAt, overdueBy: formatDuration(timing.overdueMs) } } });
  };
  const tone = overdue ? "text-warning-foreground dark:text-warning" : "text-primary";
  const progress = timing && order.timing ? Math.min(1, Math.max(0, timing.remainingMs / (order.timing.targetMinutes * 60_000))) : 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {done ? <header className="relative"><TopBar title="Sale Receipt" onBack={onBack} /><button type="button" aria-label="Wallet" onClick={() => navigate("/customer/me", { state: { openWallet: true } })} className="absolute right-3 top-2 rounded-full p-2 hover:bg-secondary"><Wallet className="h-[22px] w-[22px]" /></button></header>
        : <TopBar title="Order Details" onBack={onBack} onOrders={onOrders ?? onBack} />}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {done ? <>
          <div className="pb-6 pt-7 text-center">
            <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[12px] ring-primary/10"><Check className="h-9 w-9" strokeWidth={3} /></span>
            <h2 className="font-heading text-2xl font-bold">Sale completed</h2>
            <p className="mt-1 font-heading text-[28px] font-bold text-primary"><Points value={order.payout + compensation} plus /></p>
            <p className="mt-1 text-[13px] text-muted-foreground">Total credited to your wallet</p>
          </div>
          <section aria-label="Wallet activity">
            <h2 className="mb-3 text-base font-bold">Wallet activity</h2>
            <div className="divide-y rounded-2xl border bg-card px-4">
              {[{ title: "Gift card sale", amount: order.payout, Icon: Wallet }, ...(compensation > 0 ? [{ title: "Delay compensation", amount: compensation, Icon: Timer }] : [])].map(({ title, amount, Icon }) => <div key={title} className="flex items-center gap-2.5 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><p className="text-[13px] font-bold">{title}</p><p className="mt-0.5 break-words text-[11px] text-muted-foreground">{order.id} · {formatDateTime(order.creditedAt ?? order.placedAt)}</p></div>
                <span className="shrink-0 text-sm font-bold text-primary"><Points value={amount} plus /></span>
              </div>)}
            </div>
          </section>
          {timing && order.timing && <section aria-label="Processing time" className="mt-4 space-y-3 rounded-2xl bg-secondary/60 p-4">
            <DetailRow label="Processing time">{formatDuration(timing.durationMs)}</DetailRow>
            <DetailRow label="Processing target">{order.timing.targetMinutes} min</DetailRow>
            <DetailRow label="Time overdue"><span className={cn(overdue && "text-warning-foreground dark:text-warning")}>{overdue ? formatDuration(timing.overdueMs) : "On time"}</span></DetailRow>
            {compensation > 0 && <p className="border-t pt-3 text-[13px] leading-5 text-muted-foreground">You qualified for the {timing.tierMinutes}-minute tier. Only the highest eligible amount was added.</p>}
          </section>}
        </> : <>
          <div className="flex items-center gap-2.5 pb-3 pt-3">
            <OrderTile order={order} size={40} /><div className="min-w-0 flex-1"><p className="text-sm font-bold">{order.title}</p><p className="text-xs text-muted-foreground">{[order.format, order.faceValue].filter(Boolean).join(" · ")}</p></div>
            <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", overdue ? "bg-warning/15 text-warning-foreground dark:text-warning" : "bg-primary/10 text-primary")}>{order.status === "order_created" ? "Order Created" : "Processing"}</span>
          </div>
          {timing && <div className={cn("relative mx-auto mt-1 flex h-40 w-40 items-center justify-center", tone)}>
            <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true"><circle cx="80" cy="80" r="72" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="9" /><circle cx="80" cy="80" r="72" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 72}`} strokeDashoffset={overdue ? 0 : 2 * Math.PI * 72 * (1 - progress)} /></svg>
            <div className="relative flex flex-col items-center"><Timer className="mb-1 h-5 w-5" /><p role="timer" aria-live="off" className="font-heading text-[34px] font-bold leading-10 tabular-nums">{formatClock(overdue ? timing.overdueMs : timing.remainingMs)}</p><p className="text-[13px] font-bold">{overdue ? "Overdue" : "Time left"}</p></div>
          </div>}
          <div className="pb-5 pt-4 text-center"><h2 className="font-heading text-[22px] font-bold">{overdue ? "Still processing" : "Checking your card"}</h2><p className="mx-auto mt-2 max-w-[310px] text-[13px] leading-5 text-muted-foreground">{overdue ? "Your order is taking longer than expected. We’ll notify you when it’s done." : "You can leave this page. We’ll let you know when your order is complete."}</p></div>
          {overdue && <section role="status" aria-label="Delay compensation reminder" className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-primary/40 bg-primary/10 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Wallet className="h-5 w-5" /></span>
            <div><p className="text-base font-bold text-foreground">Your patience counts.</p><p className="mt-1 text-[13px] font-medium leading-5 text-foreground">Eligible delay compensation is automatic after a successful sale.</p></div>
          </section>}
          <section aria-label="Order info" className="space-y-2.5 rounded-2xl border bg-card p-4">
            <DetailRow label="Order number">{order.id}</DetailRow>
            <DetailRow label="Sale method">{order.method ?? "Not recorded"}</DetailRow>
            <DetailRow label="Created at">{formatDateTime(order.placedAt)}</DetailRow>
            {order.timing && timing && <><DetailRow label="Processing target">{order.timing.targetMinutes} minutes</DetailRow><DetailRow label="Due by">{formatDateTime(timing.dueAt)}</DetailRow></>}
            <div className="border-t pt-3"><DetailRow label="Estimated credit"><span className="font-heading text-lg font-bold"><Points value={order.payout} /></span></DetailRow></div>
          </section>
          {order.agentName && <div className="mt-4 flex items-center gap-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">{order.agentName[0]}</span><b className="text-sm">{order.agentName}</b><span className="flex-1 text-xs text-muted-foreground">Your agent</span>{agent && <button type="button" onClick={() => navigate(`/customer/agent/${agent.id}`)} className="flex items-center gap-1 text-xs font-bold text-primary">View profile<ChevronRight className="h-4 w-4" /></button>}</div>}
          {order.helpAgent && <p role="status" className="mt-4 text-xs font-semibold text-primary">You messaged {order.helpAgent} about this order.</p>}
          {order.sellOrderId && onSimulate && <div role="group" aria-label="Prototype simulation" className="mt-4 rounded-2xl border border-dashed p-3">
            <p className="text-xs font-semibold">Prototype simulation</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Choose how this demo order ends. No wallet is credited.</p>
            <div className="mt-2.5 grid grid-cols-3 gap-2 pr-14">
              {([["success", "Complete"], ["failed", "Fail"], ["timeout", "Time out"]] as const).map(([action, label]) => (
                <button key={action} type="button" disabled={action === "timeout" && overdue} onClick={() => onSimulate(order.sellOrderId!, action)} className="h-9 rounded-lg border bg-card text-xs font-bold disabled:opacity-40">{label}</button>
              ))}
            </div>
          </div>}
        </>}
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <button type="button" onClick={done ? () => setViewOrder(true) : chat} className={cn("flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold", !done && overdue ? "border border-primary/20 bg-primary/10 text-primary" : "bg-primary text-primary-foreground")}>
          {!done && <MessageCircle className="h-[18px] w-[18px]" />}{done ? "View Order" : agent ? `Chat with ${order.agentName}` : canMessageAgent ? "Message an agent" : "Contact Support"}
        </button>
      </div>
      {support}
      {agentSheet && <AgentHelpSheet title="Message an agent" text={`Order ${order.id} has passed its processing target. Choose an agent and we’ll send them the order details.`} closeLabel="Close agent list" onClose={() => setAgentSheet(false)} onChat={messageAgent} />}
    </div>
  );
}

const FILTER_TEXT: Record<OrderFilter, string> = { all: "All", active: "Active", success: STATUS_LABEL.success, failed: STATUS_LABEL.failed };

/** V2 My orders: summary, status chips, grouped order cards and the order detail. The filter and open order live in the URL. */
export default function OrdersV2({ orders, now, onBack, onSell, onSimulate, onHelp }: {
  orders: OrderView[]; now: number; onBack: () => void; onSell: () => void;
} & OrderActions) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("filter") as OrderFilter;
  const filter: OrderFilter = ORDER_FILTERS.includes(raw) ? raw : "all";
  const setParam = (key: string, value: string | null) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const open = orders.find((o) => o.id === params.get("order"));
  if (open) return <OrderDetail key={open.id} order={open} now={now} onBack={() => setParam("order", null)} onOrders={() => setParam("order", null)} onSimulate={onSimulate} onHelp={onHelp} />;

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
