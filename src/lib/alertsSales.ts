import type { HomeRate } from "@/lib/customerRateCatalog";

export type PlanMode = "alert" | "target" | "timed";
export type SalePlan = {
  id: string; mode: PlanMode; rate: HomeRate; amount: number; target: number;
  agent: string; when: string; authorized: boolean; status: "waiting" | "cancelled";
};
export const planLabels: Record<PlanMode, string> = { alert: "Price alert", target: "Target sale", timed: "Timed sale" };
/** Date fields are West Africa Time (UTC+1), independent of browser timezone. */
export function planTime(value: string): number {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? Date.parse(`${value}:00+01:00`) : NaN;
}
export function planError(mode: PlanMode, amount: number, target: number, agent: string, when: string, now = Date.now()): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Choose a valid card amount.";
  if (!Number.isFinite(target) || target <= 0) return "Enter a minimum payout greater than zero.";
  if (mode !== "alert" && !agent) return "Choose an agent.";
  if (mode !== "alert" && (!Number.isFinite(planTime(when)) || planTime(when) <= now)) return "Choose a future date and time in West Africa Time.";
  return null;
}
const key = "cardchat_alerts_sales_prototype";
let fallback: SalePlan[] = [];
export function loadSalePlans(): SalePlan[] {
  try { const raw = sessionStorage.getItem(key); const parsed = raw ? JSON.parse(raw) : fallback; return Array.isArray(parsed) ? parsed : []; }
  catch { return fallback; }
}
export function saveSalePlans(plans: SalePlan[]): void {
  fallback = plans;
  try { sessionStorage.setItem(key, JSON.stringify(plans)); } catch { /* Current-tab fallback only. */ }
}
