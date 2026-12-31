import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";
import type { HomeRate } from "@/lib/customerRateCatalog";
import { useEffect, useState } from "react";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";

export type PlanMode = "alert" | "target" | "timed";
export type SalePlan = {
  id: string; customerAlias?: string; mode: PlanMode; rate: HomeRate; amount: number; target: number;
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
shareSessionKey(key, "sale-plans-updated");
export function loadSalePlans(): SalePlan[] {
  try { const raw = sessionStorage.getItem(key); const parsed = raw ? JSON.parse(raw) : fallback; return Array.isArray(parsed) ? parsed : []; }
  catch { return fallback; }
}
export function saveSalePlans(plans: SalePlan[]): void {
  fallback = plans;
  try { sessionStorage.setItem(key, JSON.stringify(plans)); publishSessionKey(key); } catch { /* Current-tab fallback only. */ }
  window.dispatchEvent(new Event("sale-plans-updated"));
}

export const planningAgents = ["Agent Shera", "Justin Hardin", "Jamar Norton", "Darwin Alston", "Mike Agent"];
/** Legacy plans belong to the sample V2 account that originally created them. */
export function assignedSalePlans(plans: SalePlan[], alias: string, agent: string): SalePlan[] {
  return plans.filter(p => p.mode !== "alert" && !!agent && p.agent === agent && (p.customerAlias ?? CURRENT_CUSTOMER_ALIAS) === alias);
}
export function useSalePlans() {
  const [plans, setPlans] = useState(loadSalePlans);
  useEffect(() => {
    const refresh = () => setPlans(loadSalePlans());
    window.addEventListener("sale-plans-updated", refresh);
    return () => window.removeEventListener("sale-plans-updated", refresh);
  }, []);
  return plans;
}
