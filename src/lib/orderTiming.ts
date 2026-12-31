// Order processing targets, delay compensation and the admin Processing Times report.
// Prototype only: settings and records are session-scoped samples. Compensation shown here is
// simulated and never changes a wallet; real credits need server-side records linked to the order.
import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";
import { useEffect, useState } from "react";

export const MINUTE_MS = 60_000;

export type CompensationTier = { afterMinutes: number; points: number };
export type TimingRules = { targetMinutes: number; tiers: CompensationTier[]; appReplySeconds: number; whatsappReplySeconds: number };
export type RuleChange = { version: number; at: number; by: string; changes: string[] };
export type TimingSettings = { version: number; rules: TimingRules; history: RuleChange[] };

export const DEFAULT_TIMING_RULES: TimingRules = {
  targetMinutes: 10,
  tiers: [
    { afterMinutes: 5, points: 200 },
    { afterMinutes: 10, points: 400 },
    { afterMinutes: 15, points: 600 },
    { afterMinutes: 20, points: 1000 },
  ],
  appReplySeconds: 30,
  whatsappReplySeconds: 60,
};

export type TimingRole = "super_admin" | "team_lead" | "agent" | "finance";
export const canEditTimingRules = (role: TimingRole) => role === "super_admin";
/** Finance reviews processing records to reconcile compensation; agents see only their own orders. */
export const canReviewAllProcessing = (role: TimingRole) => role !== "agent";

const whole = (n: number) => Number.isInteger(n);

/** Why the rules cannot be saved, or null when they are valid. */
export function timingRulesError(rules: TimingRules): string | null {
  if (!whole(rules.targetMinutes) || rules.targetMinutes < 1 || rules.targetMinutes > 120) return "Processing target must be a whole number from 1 to 120 minutes.";
  if (rules.tiers.length === 0) return "Add at least one delay compensation level.";
  for (let i = 0; i < rules.tiers.length; i++) {
    const t = rules.tiers[i];
    if (!whole(t.afterMinutes) || t.afterMinutes < 1) return "Each overdue time must be a whole number of at least 1 minute.";
    if (!whole(t.points) || t.points < 1) return "Each compensation must be a whole number of at least 1 point.";
    const prev = rules.tiers[i - 1];
    if (prev && t.afterMinutes <= prev.afterMinutes) return "Overdue times must increase from one level to the next.";
    if (prev && t.points <= prev.points) return "Compensation must increase from one level to the next.";
  }
  for (const [label, value] of [["App", rules.appReplySeconds], ["WhatsApp", rules.whatsappReplySeconds]] as const) {
    if (!whole(value) || value < 5 || value > 3600) return `${label} first reply target must be a whole number from 5 to 3600 seconds.`;
  }
  return null;
}

const tiersText = (tiers: CompensationTier[]) => tiers.map((t) => `${t.afterMinutes} min → ${t.points}`).join(", ");

export function describeRuleChanges(prev: TimingRules, next: TimingRules): string[] {
  const changes: string[] = [];
  if (prev.targetMinutes !== next.targetMinutes) changes.push(`Processing target: ${prev.targetMinutes} → ${next.targetMinutes} minutes`);
  if (tiersText(prev.tiers) !== tiersText(next.tiers)) changes.push(`Delay compensation: ${tiersText(prev.tiers)} → ${tiersText(next.tiers)}`);
  if (prev.appReplySeconds !== next.appReplySeconds) changes.push(`App first reply target: ${prev.appReplySeconds} → ${next.appReplySeconds} seconds`);
  if (prev.whatsappReplySeconds !== next.whatsappReplySeconds) changes.push(`WhatsApp first reply target: ${prev.whatsappReplySeconds} → ${next.whatsappReplySeconds} seconds`);
  return changes;
}

/** Saving creates a new rule version; orders already created keep the version they started with. */
export function applyRuleChange(settings: TimingSettings, rules: TimingRules, by: string, now: number): TimingSettings {
  const changes = describeRuleChanges(settings.rules, rules);
  if (changes.length === 0 || timingRulesError(rules)) return settings;
  const version = settings.version + 1;
  return { version, rules, history: [{ version, at: now, by, changes }, ...settings.history] };
}

/** The highest level whose overdue time has been reached, paid once. Reaching a threshold exactly qualifies. */
export function compensationTier(overdueMs: number, tiers: CompensationTier[]): CompensationTier | null {
  let best: CompensationTier | null = null;
  for (const t of tiers) if (overdueMs >= t.afterMinutes * MINUTE_MS && (!best || t.afterMinutes > best.afterMinutes)) best = t;
  return best;
}
export const compensationFor = (overdueMs: number, tiers: CompensationTier[]) => compensationTier(overdueMs, tiers)?.points ?? 0;

export type TimedStatus = "processing" | "success" | "failed" | "cancelled";
export type TimedOrder = { createdAt: number; endedAt?: number; status: TimedStatus; targetMinutes: number; tiers: CompensationTier[] };

/**
 * The clock starts when the trade order is created and freezes when it ends.
 * Finishing exactly at the deadline is on time. Only successful orders are compensated;
 * while an order is still processing, `accruing` is what it would earn if it succeeded now.
 */
export function orderTiming(order: TimedOrder, now: number) {
  const dueAt = order.createdAt + order.targetMinutes * MINUTE_MS;
  const ended = order.status !== "processing" && order.endedAt != null;
  const end = ended ? (order.endedAt as number) : now;
  const overdueMs = Math.max(0, end - dueAt);
  const tier = compensationTier(overdueMs, order.tiers);
  return {
    dueAt,
    ended,
    durationMs: Math.max(0, end - order.createdAt),
    remainingMs: ended ? 0 : Math.max(0, dueAt - now),
    overdueMs,
    overdue: overdueMs > 0,
    tierMinutes: tier?.afterMinutes ?? null,
    compensation: order.status === "success" ? tier?.points ?? 0 : 0,
    accruing: order.status === "processing" ? tier?.points ?? 0 : 0,
  };
}

/** mm:ss for the live timer; minutes keep counting past 59. */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
/** Whole minutes for reports ("22 min"); under a minute is shown in seconds. Exact times stay behind the rounded text. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min`;
}

// ── Processing Times report ──
export type CreditStatus = "not_eligible" | "pending" | "credited" | "failed";
export const CREDIT_STATUS_LABEL: Record<CreditStatus, string> = { not_eligible: "Not eligible", pending: "Pending credit", credited: "Credited", failed: "Credit failed" };
export const TIMED_STATUS_LABEL: Record<TimedStatus, string> = { processing: "Processing", success: "Success", failed: "Failed", cancelled: "Cancelled" };

export type ProcessingRecord = TimedOrder & {
  orderId: string;
  customer: string;
  method: "agent" | "self";
  /** The agent holding the order when it ended (or now). Self-service orders have none. */
  agent?: string;
  /** Earlier holders, oldest first; reassigning never restarts the customer's timer. */
  previousAgents?: string[];
  ruleVersion: number;
  credit?: Exclude<CreditStatus, "not_eligible">;
};
export type ProcessingRow = ProcessingRecord & ReturnType<typeof orderTiming> & { creditStatus: CreditStatus };

export function processingRow(record: ProcessingRecord, now: number): ProcessingRow {
  const timing = orderTiming(record, now);
  return { ...record, ...timing, creditStatus: timing.compensation > 0 ? record.credit ?? "pending" : "not_eligible" };
}

export type ProcessingFilters = { q?: string; agent?: string; method?: string; status?: string; overdueOnly?: boolean; from?: number; to?: number };

/** Dates filter on when the order was created. */
export function filterProcessingRows(rows: ProcessingRow[], f: ProcessingFilters): ProcessingRow[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((r) =>
    (!q || r.orderId.toLowerCase().includes(q) || r.customer.toLowerCase().includes(q)) &&
    (!f.agent || f.agent === "all" || (f.agent === "none" ? !r.agent : r.agent === f.agent)) &&
    (!f.method || f.method === "all" || r.method === f.method) &&
    (!f.status || f.status === "all" || r.status === f.status) &&
    (!f.overdueOnly || r.overdue) &&
    (f.from == null || r.createdAt >= f.from) &&
    (f.to == null || r.createdAt <= f.to));
}

export function processingSummary(rows: ProcessingRow[]) {
  return {
    total: rows.length,
    overdue: rows.filter((r) => r.overdue).length,
    compensated: rows.filter((r) => r.compensation > 0).length,
    totalCompensation: rows.reduce((sum, r) => sum + r.compensation, 0),
  };
}

/** Average total processing time of an agent's finished orders in the last `days`; null when there is no data. */
export function agentProcessingAverage(records: ProcessingRecord[], agent: string, now: number, days = 30) {
  const done = records.filter((r) => r.agent === agent && r.status !== "processing" && r.endedAt != null && r.endedAt >= now - days * 24 * 60 * MINUTE_MS && r.endedAt <= now);
  if (done.length === 0) return null;
  return { averageMs: done.reduce((sum, r) => sum + ((r.endedAt as number) - r.createdAt), 0) / done.length, orders: done.length };
}

export function seedProcessingRecords(now: number): ProcessingRecord[] {
  const base = { targetMinutes: DEFAULT_TIMING_RULES.targetMinutes, tiers: DEFAULT_TIMING_RULES.tiers, ruleVersion: 1 };
  const r = (orderId: string, customer: string, agent: string | undefined, startedMinAgo: number, tookMin: number | null, status: TimedStatus, extra: Partial<ProcessingRecord> = {}): ProcessingRecord => ({
    ...base, orderId, customer, agent, method: agent ? "agent" : "self", status,
    createdAt: now - startedMinAgo * MINUTE_MS,
    endedAt: tookMin == null ? undefined : now - startedMinAgo * MINUTE_MS + tookMin * MINUTE_MS,
    ...extra,
  });
  return [
    r("ORD-PT-1012", "WIQTOW", "Mike Agent", 3.5, null, "processing"),
    r("ORD-PT-1011", "K7M2Q9", undefined, 22, null, "processing"),
    r("ORD-PT-1010", "N3W8QA", "Joy Agent", 95, 8, "success"),
    r("ORD-PT-1009", "WIQTOW", "Mike Agent", 60 * 26, 22, "success", { credit: "credited" }),
    r("ORD-PT-1008", "V5C1XD", "Mike Agent", 60 * 30, 10, "success"),
    r("ORD-PT-1007", "G8H3BN", "Joy Agent", 60 * 49, 15, "success", { credit: "credited" }),
    r("ORD-PT-1006", "Z1X6CV", "Tunde Agent", 60 * 52, 27, "failed"),
    r("ORD-PT-1005", "T3Y8UP", undefined, 60 * 74, 31, "success", { credit: "pending" }),
    r("ORD-PT-1004", "L4M9SK", "Tunde Agent", 60 * 80, 26, "success", { credit: "failed", previousAgents: ["Joy Agent"] }),
    r("ORD-PT-1003", "Q2W7EY", "Sarah Lead", 60 * 98, 6, "success"),
    r("ORD-PT-1002", "J9K4LM", "Mike Agent", 60 * 121, 18, "cancelled"),
    r("ORD-PT-1001", "P6R2ZT", "Joy Agent", 60 * 150, 12, "success"),
  ];
}

// ── Session-scoped prototype store ──
const KEY = "cardchat_order_timing";
const EVENT = "cardchat-order-timing";
type Store = { settings: TimingSettings; records: ProcessingRecord[] };

let memory: Store | null = null;
function store(): Store {
  if (memory) return memory;
  try {
    const raw = sessionStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Store) : null;
    if (parsed?.settings?.rules && Array.isArray(parsed.records)) return (memory = parsed);
  } catch { /* fall through to fresh sample data */ }
  const fresh: Store = { settings: { version: 1, rules: DEFAULT_TIMING_RULES, history: [] }, records: seedProcessingRecords(Date.now()) };
  write(fresh, false);
  return fresh;
}
shareSessionKey(KEY, EVENT, () => { memory = null; });
/** `share` is false only when writing fresh sample data. */
function write(next: Store, share = true) {
  memory = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); if (share) publishSessionKey(KEY); } catch { /* keep the current-tab copy */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export const getTimingSettings = () => store().settings;
export const getProcessingRecords = () => store().records;
export const saveTimingSettings = (settings: TimingSettings) => write({ ...store(), settings });
export function resetOrderTiming() { memory = null; try { sessionStorage.removeItem(KEY); } catch { /* nothing stored */ } }

export function useOrderTiming(): Store {
  const [state, setState] = useState(store);
  useEffect(() => {
    const update = () => setState(store());
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return state;
}

/** A clock that re-renders once a second, for live timers. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
