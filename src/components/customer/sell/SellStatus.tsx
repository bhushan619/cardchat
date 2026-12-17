import { ArrowRight, Check, Clock3, Loader, Plus, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dateTime";
import { cn } from "@/lib/utils";
import { brandName, currencyName, faceLabel, isOrderCompleted, type SellOrder } from "@/lib/sellFlow";
import { InfoRow, LineItem, Points, StatusTag, TopBar } from "./SellParts";

type DetailProps = { order: SellOrder; now: number; onClose: () => void; onOrders: () => void; onAgain: () => void; onBrowse: () => void };

/** Order progress while processing; the receipt once the points are credited. */
export function SellOrderDetail({ order, now, onClose, onOrders, onAgain, onBrowse }: DetailProps) {
  const done = isOrderCompleted(order, now);
  if (done) {
    return (
      <>
        <TopBar title="Sale Receipt" close onBack={onClose} onOrders={onOrders} />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <div className="pt-6 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[10px] ring-primary/15"><Check className="h-9 w-9" strokeWidth={2.9} /></div>
            <h2 className="font-heading text-2xl font-bold">Points credited</h2>
            <p className="mt-1 font-heading text-3xl font-bold text-primary"><Points value={order.total} plus /></p>
            <p className="mt-1 text-sm text-muted-foreground">Added to your CardChat Wallet</p>
          </div>
          <div className="mt-7 rounded-2xl border bg-card p-4">
            <div className="mb-1.5 border-b pb-3"><LineItem quote={order} tag={<StatusTag done />} /></div>
            <InfoRow label="Order number">{order.id}</InfoRow>
            <InfoRow label="Sale method">{order.agent ? "With an agent" : "Self-service"}</InfoRow>
            <InfoRow label="Exchange rate">1 {currencyName(order)} = <Points value={order.rate} /></InfoRow>
            <InfoRow label="Credited on">{formatDateTime(order.completesAt)}</InfoRow>
          </div>
        </div>
        <div className="shrink-0 space-y-1.5 px-5 pb-6 pt-3">
          <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={onAgain}>Sell Another Card<ArrowRight className="!size-5" /></Button>
          <Button variant="ghost" className="h-11 w-full text-primary hover:bg-primary/10 hover:text-primary" onClick={onOrders}>View My Orders</Button>
        </div>
      </>
    );
  }
  const steps = [
    { icon: Check, title: "Order submitted", text: "Your card details were sent automatically.", state: "past" },
    { icon: Loader, title: "Processing", text: "We’re checking your gift card.", state: "now" },
    { icon: Wallet, title: "Wallet credit", text: "Points will be added after approval.", state: "later" },
  ];
  return (
    <>
      <TopBar title="Order Details" close onBack={onClose} onOrders={onOrders} marked />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="pt-4 text-center">
          <div className="mx-auto mb-4 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-warning/15 text-warning"><Clock3 className="h-9 w-9" /></div>
          <h2 className="font-heading text-2xl font-bold">Sale in progress</h2>
          <p className="mx-auto mt-2 max-w-[19rem] text-sm text-muted-foreground">Feel free to browse or sell another card. We’ll notify you when your points arrive.</p>
        </div>
        <div className="mt-6 rounded-2xl border bg-card p-4">
          <div className="mb-1.5 border-b pb-3"><LineItem quote={order} tag={<StatusTag done={false} />} /></div>
          <InfoRow label="Order number">{order.id}</InfoRow>
          <InfoRow label="Estimated Points"><Points value={order.total} /></InfoRow>
        </div>
        <ol className="mt-6 space-y-4">
          {steps.map((s) => (
            <li key={s.title} className={cn("flex gap-3", s.state === "later" && "opacity-50")}>
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", s.state === "past" ? "bg-primary text-primary-foreground" : s.state === "now" ? "bg-warning/15 text-warning" : "bg-secondary")}>
                <s.icon className={cn("h-4 w-4", s.state === "now" && "animate-spin")} />
              </span>
              <div><b className="text-[15px]">{s.title}</b><p className="text-[13px] text-muted-foreground">{s.text}</p></div>
            </li>
          ))}
        </ol>
      </div>
      <div className="shrink-0 space-y-1.5 px-5 pb-6 pt-3">
        <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={onAgain}><Plus className="!size-5" />Sell Another Card</Button>
        <Button variant="ghost" className="h-11 w-full text-primary hover:bg-primary/10 hover:text-primary" onClick={onBrowse}>Continue Browsing</Button>
      </div>
    </>
  );
}

export function SellOrders({ orders, now, onBack, onOpen, onCalculator }: {
  orders: SellOrder[]; now: number; onBack: () => void; onOpen: (id: string) => void; onCalculator: () => void;
}) {
  return (
    <>
      <TopBar title="My Orders" onBack={onBack} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {orders.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">No orders yet</p>}
        <ul className="space-y-3">
          {orders.map((order) => {
            const done = isOrderCompleted(order, now);
            return (
              <li key={order.id}>
                <button type="button" aria-label={`Order ${order.id}`} onClick={() => onOpen(order.id)} className="w-full rounded-2xl border bg-card p-4 text-left">
                  <LineItem quote={order} tag={<StatusTag done={done} />} />
                  <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm">
                    <span className="text-muted-foreground">{order.id} · {formatDateTime(order.submittedAt)}</span>
                    <b className={cn(done && "text-primary")}><Points value={order.total} plus={done} /></b>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={onCalculator}>Back to Calculator</Button>
      </div>
    </>
  );
}

/** In-app notice shown on any screen of the flow when a sale is credited. */
export function SaleBanner({ order, onOpen, onDismiss }: { order: SellOrder; onOpen: () => void; onDismiss: () => void }) {
  return (
    <div role="status" className="absolute inset-x-3 top-3 z-[60] flex items-start gap-3 rounded-2xl border bg-card p-3 shadow-xl">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-3 text-left">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Wallet className="h-5 w-5" /></span>
        <span className="min-w-0 text-sm">
          <b className="block">Sale completed</b>
          <span className="block">{brandName(order)} · {faceLabel(order)} · <b className="text-primary"><Points value={order.total} plus /></b></span>
          <span className="block text-xs text-muted-foreground">Points credited. Tap to view receipt.</span>
        </span>
      </button>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss} className="rounded-full p-1 text-muted-foreground"><X className="h-4 w-4" /></button>
    </div>
  );
}
