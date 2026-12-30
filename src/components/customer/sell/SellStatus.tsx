import { Wallet, X } from "lucide-react";
import { brandName, faceLabel, type SellOrder } from "@/lib/sellFlow";
import { Points } from "./SellParts";
import { sellOrderView } from "@/lib/customerOrders";
import { OrderDetail, type OrderSimulation } from "@/components/customer/v2/OrdersV2";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";

type DetailProps = { order: SellOrder; now: number; onClose: () => void; onOrders: () => void; onAgain: () => void; onBrowse: () => void; onSimulate?: (orderId: string, action: OrderSimulation) => void; onHelp?: (orderId: string, agent: string) => void };

/** Use the same order details and receipt as V2 My orders. */
export function SellOrderDetail({ order, now, onClose, onOrders, onSimulate, onHelp }: DetailProps) {
  const { navigate } = useCustomerNavigation();
  return <OrderDetail order={sellOrderView(order, now)} now={now} onBack={onClose} onOrders={onOrders} onSupport={() => navigate("/customer/chat")} onSimulate={onSimulate} onHelp={onHelp} />;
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
