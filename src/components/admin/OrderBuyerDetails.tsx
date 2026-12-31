import { formatDateTime } from "@/lib/dateTime";
import type { OrderBuyer } from "@/lib/orderBuyers";

export function BuyerSummary({ orderId, buyer }: { orderId: string; buyer?: OrderBuyer }) {
  return <section aria-label={`Buyer follow-up for ${orderId}`} className="space-y-1.5 rounded-lg border bg-card p-3 text-xs">
    <p className="font-semibold break-all">Order number · {orderId}</p>
    {buyer ? <><p>Buyer · <span className="font-medium">{buyer.name}</span>{buyer.id ? ` (${buyer.id})` : ""}</p><p className={buyer.status === "accepted" ? "text-success" : "text-muted-foreground"}>{buyer.status === "accepted" ? `Accepted · ${formatDateTime(buyer.acceptedAt)}` : buyer.status === "pending" ? "Awaiting buyer acceptance" : "Buyer review required"}</p>{buyer.information && <p className="text-muted-foreground break-words">{buyer.information.split("||").join(" · ")}</p>}</> : <p className="text-muted-foreground">No buyer has accepted this order yet.</p>}
  </section>;
}
export default function OrderBuyerDetails({ buyer }: { buyer?: OrderBuyer }) {
  return <section aria-label="Buyer Details" className="h-full rounded-xl border bg-card p-5">
    <h3 className="mb-5 text-sm font-semibold">Buyer Details</h3>
    {!buyer ? <p className="text-sm text-muted-foreground">No buyer has accepted this order yet.</p> : <dl className="divide-y text-sm">
      {[["Buyer Name", buyer.name], ...(buyer.id ? [["Buyer ID", buyer.id]] : []), ["Card Status", buyer.status === "accepted" ? "Accepted" : buyer.status === "pending" ? "Awaiting acceptance" : "Review required"], ["Create Time", formatDateTime(buyer.selectedAt)], ...(buyer.acceptedAt ? [["Accepted Time", formatDateTime(buyer.acceptedAt)]] : []), ...(buyer.rate !== undefined ? [["Buyer rate (CNY)", buyer.rate.toFixed(4)]] : []), ...(buyer.information ? [["Buyer information", buyer.information.split("||").join(" · ")]] : [])].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3 first:pt-0"><dt className="text-muted-foreground shrink-0">{label}</dt><dd className="text-right font-medium break-words">{value}</dd></div>)}
    </dl>}
  </section>;
}
