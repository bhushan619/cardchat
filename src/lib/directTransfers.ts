import { MIN_WITHDRAWAL, MAX_WITHDRAWAL, withdrawalLimitsLabel, withdrawalWithinLimits } from "@/lib/withdrawalRules";

export const DIRECT_TRANSFERS_KEY = "cardchat_direct_customer_transfers";

export type DirectTransferRole = "super_admin" | "team_lead" | "agent" | "finance";

export type DirectTransferOrder = {
  id: string;
  customer: string;
  status: string;
  amount: number;
  unitPrice: number;
  cardType: string;
};

export type DirectTransferDraft = {
  alias: string;
  amount: number;
  pointsRate: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  verified: boolean;
  orderId?: string | null;
  reason: string;
};

export type DirectTransfer = {
  id: string;
  alias: string;
  amount: number;
  pointsRate: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  orderId: string | null;
  reason: string;
  channel: string;
  status: "successful";
  reference: string;
  createdAt: string;
};

const fallback = new Map<string, string>();

export function canCreateDirectTransfer(role: string): boolean {
  return role === "super_admin";
}

export function successfulOrdersForCustomer<T extends DirectTransferOrder>(orders: T[], alias: string | null): T[] {
  if (!alias) return [];
  return orders.filter((order) => order.customer === alias && order.status === "success");
}

export function directTransfersForCustomer(records: DirectTransfer[], alias: string | null): DirectTransfer[] {
  if (!alias) return [];
  return records.filter((record) => record.alias === alias);
}

/** The prototype balance is the wallet balance less successful direct transfers. */
export function availableDirectTransferBalance(walletBalance: number, records: DirectTransfer[], alias: string | null): number {
  if (!alias) return 0;
  const sent = directTransfersForCustomer(records, alias).reduce((sum, record) => sum + record.amount, 0);
  return Math.max(0, walletBalance - sent);
}

export function validateDirectTransfer(
  draft: DirectTransferDraft,
  context: { balance: number; eligibleOrderIds: string[] },
): string | null {
  if (!draft.alias.trim()) return "Select a customer.";
  if (!draft.bankName.trim()) return "Select a bank.";
  if (!/^\d{10}$/.test(draft.accountNumber)) return "Enter a 10-digit bank account number.";
  if (!draft.verified) return "Verify the bank account before sending.";
  if (!draft.accountName.trim()) return "Recipient name is required after verification.";
  if (!Number.isFinite(draft.pointsRate) || draft.pointsRate <= 0) return "Enter a points rate greater than zero.";
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) return "Enter a transfer amount greater than zero.";
  if (!withdrawalWithinLimits(draft.amount)) return `Amount must be between ${withdrawalLimitsLabel}.`;
  if (draft.amount > context.balance) return "Transfer amount exceeds available wallet balance.";
  if (draft.orderId && !context.eligibleOrderIds.includes(draft.orderId)) {
    return "Select a successful order belonging to this customer.";
  }
  if (!draft.orderId && !draft.reason.trim()) return "Add a reason when no order is linked.";
  return null;
}

export function makeDirectTransfer(
  draft: DirectTransferDraft,
  channel: string,
  now = new Date(),
): DirectTransfer {
  const stamp = now.getTime().toString(36).toUpperCase();
  return {
    id: `DT-${stamp}`,
    alias: draft.alias,
    amount: draft.amount,
    pointsRate: draft.pointsRate,
    bankName: draft.bankName,
    accountNumber: draft.accountNumber,
    accountName: draft.accountName,
    orderId: draft.orderId || null,
    reason: draft.reason.trim(),
    channel,
    status: "successful",
    reference: `DTR${stamp}`,
    createdAt: now.toISOString(),
  };
}

function readStorage(): string | null {
  if (fallback.has(DIRECT_TRANSFERS_KEY)) return fallback.get(DIRECT_TRANSFERS_KEY) ?? null;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(DIRECT_TRANSFERS_KEY);
  } catch {
    return null;
  }
}

export function readDirectTransfers(): DirectTransfer[] {
  try {
    const parsed = JSON.parse(readStorage() || "[]");
    return Array.isArray(parsed) ? parsed as DirectTransfer[] : [];
  } catch {
    return [];
  }
}

export function writeDirectTransfers(records: DirectTransfer[]): void {
  const value = JSON.stringify(records);
  if (typeof window === "undefined") {
    fallback.set(DIRECT_TRANSFERS_KEY, value);
    return;
  }
  try {
    window.sessionStorage.setItem(DIRECT_TRANSFERS_KEY, value);
    fallback.delete(DIRECT_TRANSFERS_KEY);
  } catch {
    fallback.set(DIRECT_TRANSFERS_KEY, value);
  }
}

export const directTransferLimits = { min: MIN_WITHDRAWAL, max: MAX_WITHDRAWAL };
