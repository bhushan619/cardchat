import type { FundAdjustment } from "@/data/mock";
import { formatDateTime } from "@/lib/dateTime";

export const POINTS_ADJUSTMENTS_KEY = "cardchat_fund_adjustments";

export type PointsAdjustmentRecord = FundAdjustment & { orderId?: string };

export type PointsAdjustmentDraft = {
  alias: string;
  type: "addition" | "deduction";
  amount: number;
  reason: string;
  orderId?: string | null;
};

const fallback = new Map<string, string>();

export function validatePointsAdjustment(draft: PointsAdjustmentDraft): string | null {
  if (!draft.alias.trim()) return "Select a customer.";
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) return "Enter an adjustment amount greater than zero.";
  if (!draft.reason.trim()) return "Add a reason for the adjustment.";
  return null;
}

export function pointsAdjustmentDelta(records: PointsAdjustmentRecord[], alias: string | null): number {
  if (!alias) return 0;
  return records
    .filter((record) => record.customerAlias === alias)
    .reduce((sum, record) => sum + (record.type === "addition" ? record.amount : -record.amount), 0);
}

export function makePointsAdjustment(
  draft: PointsAdjustmentDraft,
  performedBy: string,
  now = new Date(),
): PointsAdjustmentRecord {
  return {
    id: `FA-${now.getTime().toString(36).toUpperCase()}`,
    customerAlias: draft.alias,
    type: draft.type,
    amount: draft.amount,
    reason: draft.reason.trim(),
    performedBy,
    timestamp: formatDateTime(now),
    orderId: draft.orderId || undefined,
  };
}

function readStorage(): string | null {
  if (fallback.has(POINTS_ADJUSTMENTS_KEY)) return fallback.get(POINTS_ADJUSTMENTS_KEY) ?? null;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(POINTS_ADJUSTMENTS_KEY);
  } catch {
    return null;
  }
}

export function readPointsAdjustments(): PointsAdjustmentRecord[] {
  try {
    const parsed = JSON.parse(readStorage() || "[]");
    return Array.isArray(parsed) ? parsed as PointsAdjustmentRecord[] : [];
  } catch {
    return [];
  }
}

export function writePointsAdjustments(records: PointsAdjustmentRecord[]): void {
  const value = JSON.stringify(records);
  if (typeof window === "undefined") {
    fallback.set(POINTS_ADJUSTMENTS_KEY, value);
    return;
  }
  try {
    window.sessionStorage.setItem(POINTS_ADJUSTMENTS_KEY, value);
    fallback.delete(POINTS_ADJUSTMENTS_KEY);
  } catch {
    fallback.set(POINTS_ADJUSTMENTS_KEY, value);
  }
}
