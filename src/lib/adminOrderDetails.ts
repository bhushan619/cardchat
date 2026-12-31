import { parseDateTime } from "@/lib/dateTime";
export function orderAmounts(order: { unitPrice: number; nairaRate: number; amount: number }) {
  const valid = Number.isFinite(Number(order.nairaRate)) && Number(order.nairaRate) > 0 && Number.isFinite(Number(order.unitPrice)) && Number.isFinite(Number(order.amount));
  return { cardRate: valid ? Number(order.unitPrice) / Number(order.nairaRate) : null, totalRelease: valid ? Number(order.unitPrice) * Number(order.amount) : null };
}
export function orderMatchesDates(created: string, from?: Date, to?: Date) {
  if (!from && !to) return true;
  const date = parseDateTime(created);
  return !!date && (!from || date >= from) && (!to || date <= to);
}
