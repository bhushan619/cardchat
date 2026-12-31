import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";
import { useEffect, useState } from "react";

/** New User 7-Day Trading Reward: rules, statuses and the session-scoped prototype store. */
export type RewardChannel = "app" | "whatsapp";
export type RewardTier = { id: string; /** 0 = first successful transaction, no minimum amount */ threshold: number; reward: number };
export type RewardConfig = { enabled: boolean; windowDays: number; tiers: RewardTier[] };
export type RewardOrder = { id: string; amount: number; status: "success" | "cancelled" | "failed"; at: number; channel?: RewardChannel };
export type ClaimState = "claimed" | "in_review" | "rejected";
export type RewardClaim = { status: ClaimState; amount: number; at: number };
export type Participant = {
  alias: string;
  /** Only App users qualify for the New User 7-Day Reward; WhatsApp users are excluded. */
  channel?: RewardChannel;
  registeredAt: number;
  orders: RewardOrder[];
  claims: Record<string, RewardClaim>;
  /** Reason the account was flagged (duplicate registration, shared device…); its rewards wait for review. */
  suspicious?: string;
};
export type TierStatus = "not_qualified" | "ready" | "claimed" | "in_review" | "rejected" | "expired";

export const DAY_MS = 86_400_000;
export const DEFAULT_REWARD_CONFIG: RewardConfig = {
  enabled: true,
  windowDays: 7,
  tiers: [
    { id: "first", threshold: 0, reward: 1_000 },
    { id: "t50k", threshold: 50_000, reward: 1_500 },
    { id: "t150k", threshold: 150_000, reward: 2_000 },
    { id: "t350k", threshold: 350_000, reward: 4_000 },
    { id: "t700k", threshold: 700_000, reward: 7_000 },
  ],
};

export const STATUS_LABEL: Record<TierStatus, string> = {
  not_qualified: "Not Qualified",
  ready: "Ready to Claim",
  claimed: "Claimed",
  in_review: "Under Review",
  rejected: "Rejected",
  expired: "Expired",
};

export const pointsLabel = (n: number) => `${Math.round(n).toLocaleString("en-US")} points`;
export const tierRequirement = (t: RewardTier) =>
  t.threshold === 0 ? "First successful transaction" : `Total successful transactions ≥ ${pointsLabel(t.threshold)}`;

export const activityEnd = (p: Participant, c: RewardConfig) => p.registeredAt + c.windowDays * DAY_MS;
export const isEligibleParticipant = (p: Participant) => (p.channel ?? "app") === "app";

/** Only successful App orders placed by App users inside the activity period count. */
export function countedOrders(p: Participant, c: RewardConfig): RewardOrder[] {
  if (!isEligibleParticipant(p)) return [];
  const end = activityEnd(p, c);
  return p.orders.filter((o) => o.status === "success" && (o.channel ?? "app") === "app" && o.at >= p.registeredAt && o.at < end);
}
export const successfulTotal = (p: Participant, c: RewardConfig) => countedOrders(p, c).reduce((s, o) => s + o.amount, 0);
export const successfulCount = (p: Participant, c: RewardConfig) => countedOrders(p, c).length;

export function tierQualified(t: RewardTier, total: number, count: number): boolean {
  return t.threshold === 0 ? count >= 1 : total >= t.threshold;
}

export function tierStatus(p: Participant, t: RewardTier, c: RewardConfig, now: number): TierStatus {
  if (!isEligibleParticipant(p)) return "not_qualified";
  const claim = p.claims[t.id];
  if (claim) return claim.status;
  if (tierQualified(t, successfulTotal(p, c), successfulCount(p, c))) return now >= activityEnd(p, c) ? "expired" : "ready";
  return "not_qualified";
}

/** Claim a tier once. Flagged accounts wait for review; a rejected tier never blocks the others. */
export function claimTier(p: Participant, tierId: string, c: RewardConfig, now: number): Participant {
  const tier = c.tiers.find((t) => t.id === tierId);
  if (!c.enabled || !tier || tierStatus(p, tier, c, now) !== "ready") return p;
  const claim: RewardClaim = { status: p.suspicious ? "in_review" : "claimed", amount: tier.reward, at: now };
  return { ...p, claims: { ...p.claims, [tierId]: claim } };
}

export function reviewClaim(p: Participant, tierId: string, approve: boolean, now: number): Participant {
  const claim = p.claims[tierId];
  if (!claim || claim.status !== "in_review") return p;
  return { ...p, claims: { ...p.claims, [tierId]: { ...claim, status: approve ? "claimed" : "rejected", at: now } } };
}

/** Amount actually credited to the account: approved claims only. */
export const creditedTotal = (p: Participant) =>
  (isEligibleParticipant(p) ? Object.values(p.claims).reduce((s, cl) => s + (cl.status === "claimed" ? cl.amount : 0), 0) : 0);
export const rewardCost = (ps: Participant[]) => ps.reduce((s, p) => s + creditedTotal(p), 0);
export const maxReward = (c: RewardConfig) => c.tiers.reduce((s, t) => s + t.reward, 0);

export type RewardClaimRecord = {
  id: string;
  alias: string;
  tierId: string;
  requirement: string;
  status: ClaimState;
  amount: number;
  at: number;
};

/** One shared claim feed for admin records, reviews and paid-reward reporting. */
export function claimRecords(participants: Participant[], config: RewardConfig): RewardClaimRecord[] {
  return participants
    .filter(isEligibleParticipant)
    .flatMap((p) => Object.entries(p.claims).map(([tierId, claim]) => {
      const tier = config.tiers.find((t) => t.id === tierId);
      return {
        id: `NU-${p.alias}-${tierId}`,
        alias: p.alias,
        tierId,
        requirement: tier ? tierRequirement(tier) : tierId,
        status: claim.status,
        amount: claim.amount,
        at: claim.at,
      };
    }))
    .sort((a, b) => b.at - a.at);
}

export function progressPercent(total: number, c: RewardConfig): number {
  const top = Math.max(...c.tiers.map((t) => t.threshold), 0);
  return top <= 0 ? 0 : Math.min(100, (total / top) * 100);
}

/** Welcome card measures progress against the next amount milestone, not the final tier. */
export function welcomeRewardProgress(total: number, c: RewardConfig) {
  const next = c.tiers.find((t) => t.threshold > total);
  const target = next?.threshold ?? Math.max(...c.tiers.map((t) => t.threshold), 0);
  return { next, target, remaining: Math.max(0, target - total), percent: target > 0 ? Math.min(100, Math.round(total / target * 100)) : 0 };
}

/** The icon stays while the activity runs, or while something is still claimable or under review. */
export function showRewardIcon(p: Participant, c: RewardConfig, now: number): boolean {
  if (!c.enabled || !isEligibleParticipant(p)) return false;
  if (now < activityEnd(p, c)) return true;
  return c.tiers.some((t) => ["ready", "in_review"].includes(tierStatus(p, t, c, now)));
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "Ended";
  const mins = Math.floor(ms / 60_000);
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function validateConfig(c: RewardConfig): string | null {
  if (!Number.isInteger(c.windowDays) || c.windowDays < 1 || c.windowDays > 90) return "Activity period must be 1 to 90 whole days.";
  if (!c.tiers.length || c.tiers[0].threshold !== 0) return "The first reward must be for the first successful transaction.";
  for (let i = 0; i < c.tiers.length; i++) {
    const t = c.tiers[i];
    if (!Number.isFinite(t.reward) || t.reward <= 0) return "Every reward must be more than 0 points.";
    if (i > 0 && (!Number.isFinite(t.threshold) || t.threshold <= c.tiers[i - 1].threshold)) return "Each requirement must be higher than the one before it.";
  }
  return null;
}

/* ---------- Prototype store (session-scoped; no wallet or sales-system effects) ---------- */
export const ME_REWARD_ALIAS = "WIQTOW";
export type RewardState = { config: RewardConfig; participants: Participant[] };
const KEY = "cardchat_new_user_reward";
const EVENT = "cardchat-new-user-reward";

function seed(now: number): RewardState {
  const h = 3_600_000;
  const ord = (id: string, amount: number, at: number, status: RewardOrder["status"] = "success"): RewardOrder => ({ id, amount, status, at });
  const paid = (amount: number, at: number): RewardClaim => ({ status: "claimed", amount, at });
  const a = now - 3 * DAY_MS, k = now - 5 * DAY_MS, d = now - 2 * DAY_MS, b = now - 9 * DAY_MS;
  return {
    config: DEFAULT_REWARD_CONFIG,
    participants: [
      { alias: ME_REWARD_ALIAS, channel: "app", registeredAt: now - 16 * h, orders: [], claims: {} },
      { alias: "A7X3KP", channel: "app", registeredAt: a, orders: [ord("ORD-7101", 60_000, a + 5 * h), ord("ORD-7118", 40_000, a + 20 * h, "cancelled"), ord("ORD-7140", 120_000, a + 40 * h)],
        claims: { first: paid(1_000, a + 6 * h), t50k: paid(1_500, a + 7 * h) } },
      { alias: "R4P8TN", channel: "app", registeredAt: k, orders: [ord("ORD-7032", 280_000, k + 10 * h), ord("ORD-7066", 440_000, k + 60 * h)],
        claims: { first: paid(1_000, k + 11 * h), t50k: paid(1_500, k + 11 * h), t150k: paid(2_000, k + 11 * h), t350k: paid(4_000, k + 61 * h), t700k: paid(7_000, k + 61 * h) } },
      { alias: "D3F9RX", channel: "app", registeredAt: d, suspicious: "Same device ID as R4P8TN", orders: [ord("ORD-7155", 55_000, d + 8 * h)],
        claims: { first: { status: "in_review", amount: 1_000, at: d + 9 * h } } },
      { alias: "H2L6YD", channel: "app", registeredAt: b, orders: [ord("ORD-6950", 20_000, b + 30 * h), ord("ORD-7160", 90_000, b + 8 * DAY_MS)],
        claims: { first: paid(1_000, b + 31 * h) } },
    ],
  };
}

export function getRewardState(): RewardState {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as RewardState;
      if (s?.config?.tiers?.length && Array.isArray(s.participants)) return s;
    }
  } catch { /* fall through to a fresh state */ }
  const fresh = seed(Date.now());
  saveRewardState(fresh, false);
  return fresh;
}

let memory: RewardState | null = null;
shareSessionKey(KEY, EVENT, () => { memory = null; });
/** `share` is false only when writing fresh sample data, which must not replace another tab's records. */
export function saveRewardState(state: RewardState, share = true) {
  memory = state;
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); if (share) publishSessionKey(KEY); } catch { /* keep the current-tab copy */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}
const current = () => memory ?? (memory = getRewardState());

export function updateParticipant(alias: string, change: (p: Participant) => Participant) {
  const s = current();
  saveRewardState({ ...s, participants: s.participants.map((p) => (p.alias === alias ? change(p) : p)) });
}
export const saveRewardConfig = (config: RewardConfig) => saveRewardState({ ...current(), config });
export const resetRewardState = () => saveRewardState(seed(Date.now()));

export function useRewardState(): RewardState {
  const [state, setState] = useState(current);
  useEffect(() => {
    const update = () => setState(current());
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return state;
}
