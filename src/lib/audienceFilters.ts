/** Customer audience filters for notification campaigns. Values are whole units:
 * days for registration/last active, points for transaction amount.
 * Single value N matches N <= metric < N + 1; range A–B matches A <= metric < B + 1. */
export type AudienceFilterKey = "registration" | "transactionAmount" | "lastActive";

export interface AudienceFilter {
  enabled: boolean;
  mode: "single" | "range";
  value: number;
  from: number;
  to: number;
}

export type AudienceFilters = Record<AudienceFilterKey, AudienceFilter>;

export const AUDIENCE_FILTER_META: Record<AudienceFilterKey, { label: string; unit: string; help: string }> = {
  registration: { label: "Registration time", unit: "days", help: "Days since the customer registered" },
  transactionAmount: { label: "Transaction amount", unit: "pts", help: "Customer's total transaction amount" },
  lastActive: { label: "Last active time", unit: "days", help: "Days since the customer was last active" },
};

export const emptyAudienceFilter = (): AudienceFilter => ({ enabled: false, mode: "single", value: 0, from: 0, to: 1 });

export const emptyAudienceFilters = (): AudienceFilters => ({
  registration: emptyAudienceFilter(),
  transactionAmount: emptyAudienceFilter(),
  lastActive: emptyAudienceFilter(),
});

export function matchesAudienceFilter(metric: number, filter: AudienceFilter): boolean {
  if (!filter.enabled) return true;
  if (filter.mode === "single") return metric >= filter.value && metric < filter.value + 1;
  const lo = Math.min(filter.from, filter.to);
  const hi = Math.max(filter.from, filter.to);
  return metric >= lo && metric < hi + 1;
}

export function matchesAudienceFilters(
  metrics: Record<AudienceFilterKey, number>,
  filters: AudienceFilters | undefined,
): boolean {
  if (!filters) return true;
  return (Object.keys(filters) as AudienceFilterKey[]).every((k) => matchesAudienceFilter(metrics[k], filters[k]));
}

export function audienceFilterError(filters: AudienceFilters | undefined): string | null {
  if (!filters) return null;
  for (const k of Object.keys(filters) as AudienceFilterKey[]) {
    const f = filters[k];
    if (!f.enabled) continue;
    const nums = f.mode === "single" ? [f.value] : [f.from, f.to];
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) return `${AUDIENCE_FILTER_META[k].label}: enter values of 0 or more`;
    if (f.mode === "range" && f.from > f.to) return `${AUDIENCE_FILTER_META[k].label}: "From" must not exceed "To"`;
  }
  return null;
}

export function describeAudienceFilter(k: AudienceFilterKey, f: AudienceFilter): string {
  const { label, unit } = AUDIENCE_FILTER_META[k];
  return f.mode === "single" ? `${label}: ${f.value} ${unit}` : `${label}: ${f.from}–${f.to} ${unit}`;
}
