/** Wallet history filters for the V2 wallet screen. */
export type WalletTxType = "all" | "credit" | "withdrawal";
export type WalletDatePreset = "any" | "today" | "7d" | "month" | "custom";

export interface WalletFilter {
  type: WalletTxType;
  preset: WalletDatePreset;
  /** Custom range, yyyy-MM-dd, both days included; an empty side is open. */
  from?: string;
  to?: string;
}

export const NO_WALLET_FILTER: WalletFilter = { type: "all", preset: "any" };

/** Wallet rows store their day as dd/MM/yyyy. */
export function walletTxDay(date: string): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date.trim());
  if (!match) return null;
  const day = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  return Number.isNaN(day.getTime()) ? null : day;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const inputDay = (value?: string) => {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};

export function walletTxMatches(tx: { type: string; date: string }, filter: WalletFilter, now: Date): boolean {
  if (filter.type !== "all" && tx.type !== filter.type) return false;
  if (filter.preset === "any") return true;
  const day = walletTxDay(tx.date);
  if (!day) return false;
  const today = startOfDay(now);
  if (filter.preset === "today") return day.getTime() === today.getTime();
  if (filter.preset === "7d") {
    const first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    return day >= first && day <= today;
  }
  if (filter.preset === "month") return day.getFullYear() === today.getFullYear() && day.getMonth() === today.getMonth();
  const from = inputDay(filter.from);
  const to = inputDay(filter.to);
  return (!from || day >= from) && (!to || day <= to);
}

export function walletFilterActive(filter: WalletFilter): boolean {
  return filter.type !== "all" || filter.preset !== "any";
}
