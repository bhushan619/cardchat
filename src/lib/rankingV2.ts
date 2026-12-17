import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";

/** Rules and sample data for the new-version leaderboard screens (/customer/ranking-v2). */
export type Tier = { threshold: number; reward: number };

export const V2_TIERS: Tier[] = [
  { threshold: 2_000_000, reward: 10_000 },
  { threshold: 3_000_000, reward: 20_000 },
  { threshold: 5_000_000, reward: 30_000 },
  { threshold: 7_000_000, reward: 50_000 },
  { threshold: 10_000_000, reward: 100_000 },
  { threshold: 20_000_000, reward: 170_000 },
];

export type Round = { year: number; month: number; half: 1 | 2 };
export const CURRENT_ROUND: Round = { year: 2026, month: 11, half: 1 };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** First and last day of a round: the month is split into two halves. */
export function roundDays(round: Round): [number, number] {
  const days = new Date(round.year, round.month + 1, 0).getDate();
  const split = Math.floor(days / 2);
  return round.half === 1 ? [1, split] : [split + 1, days];
}

export function roundLabel(round: Round, withYear = true): string {
  const [first, last] = roundDays(round);
  return `${MONTHS[round.month]} ${first}–${last}${withYear ? `, ${round.year}` : ""}`;
}

export type Trader = { alias: string; volume: number; reachedAt?: number };
export type RankedTrader = Trader & { rank: number; reward: number };

export const ME_ALIAS = CURRENT_CUSTOMER_ALIAS;
export const MY_ROUND_VOLUME = 7_280_400;

export const ROUND_TRADERS: Trader[] = [
  { alias: "V3K8QM", volume: 608_360_675 },
  { alias: "4OX2LD", volume: 42_355_215 },
  { alias: "7UP9RT", volume: 37_852_950 },
  { alias: "MO4W7B", volume: 37_520_800 },
  { alias: "KA61ZN", volume: 32_150_000 },
  { alias: "NC8H3F", volume: 28_752_000 },
  { alias: "AX27YJ", volume: 24_186_000 },
  { alias: "JB5T0C", volume: 22_160_400 },
  { alias: "TO93GE", volume: 19_864_000 },
  { alias: "EI4M6S", volume: 17_675_000 },
  { alias: "RW7D2H", volume: 16_420_000 },
  { alias: "LQ05XV", volume: 15_108_500 },
  { alias: "ZB3N9A", volume: 13_950_000 },
  { alias: "HY6C1U", volume: 12_304_750 },
  { alias: "PD82FK", volume: 10_860_000 },
  { alias: "GS4J7W", volume: 9_415_200 },
  { alias: "UC19RB", volume: 8_102_000 },
  { alias: ME_ALIAS, volume: MY_ROUND_VOLUME },
  { alias: "FN5L3T", volume: 6_540_000 },
  { alias: "XE70PY", volume: 5_210_300 },
  { alias: "IM2G8Z", volume: 3_875_000 },
  { alias: "OK64SD", volume: 2_640_000 },
  { alias: "WT9B5C", volume: 1_480_500 },
  { alias: "DJ31HQ", volume: 620_000 },
];

export function tierFor(volume: number): Tier | null {
  let found: Tier | null = null;
  for (const tier of V2_TIERS) if (volume >= tier.threshold) found = tier;
  return found;
}

export function nextTierFor(volume: number): Tier | null {
  return V2_TIERS.find((tier) => volume < tier.threshold) ?? null;
}

export const tierReward = (volume: number) => tierFor(volume)?.reward ?? 0;

/** Only traders with volume above zero are ranked; ties go to whoever got there first. */
export function rankTraders(list: Trader[]): RankedTrader[] {
  return list
    .filter((t) => t.volume > 0)
    .sort((a, b) => b.volume - a.volume || (a.reachedAt ?? 0) - (b.reachedAt ?? 0))
    .map((t, i) => ({ ...t, rank: i + 1, reward: tierReward(t.volume) }));
}

/** Progress towards the next volume tier. */
export function tierProgress(volume: number): { next: Tier | null; percent: number; remaining: number } {
  const next = nextTierFor(volume);
  if (!next) return { next: null, percent: 100, remaining: 0 };
  return { next, percent: Math.floor((volume / next.threshold) * 100), remaining: next.threshold - volume };
}

/** Volume a trader outside the Top 10 still needs to match 10th place; null when ranked 1–10 or unranked. */
export function gapToTenth(ranked: RankedTrader[], alias: string): number | null {
  const me = ranked.find((t) => t.alias === alias);
  const tenth = ranked[9];
  if (!me || !tenth || me.rank <= 10) return null;
  return tenth.volume - me.volume;
}

export const maskAlias = (alias: string) => `${alias.slice(0, 2)}••••`;
export const formatWhole = (n: number) => n.toLocaleString("en-US");

/** 608360675 → "608.36M"; 2000000 → "2M". */
export function compactVolume(n: number): string {
  if (n >= 1_000_000) return `${parseFloat((n / 1_000_000).toFixed(2))}M`;
  if (n >= 1_000) return `${parseFloat((n / 1_000).toFixed(1))}K`;
  return String(n);
}

export function ordinal(n: number): string {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

export const tierLevel = (threshold: number) => V2_TIERS.findIndex((t) => t.threshold === threshold);

/** A closed round: the volume tier reached and the final rank when it was in the Top 10. */
export type PastRound = Round & { tier: number; rank: number | null };
const past = (month: number, half: 1 | 2, tierM: number, rank: number | null = null): PastRound =>
  ({ year: 2026, month, half, tier: tierM * 1_000_000, rank });

/** Newest first. */
export const MY_HISTORY: PastRound[] = [
  past(10, 2, 20, 1), past(10, 1, 10, 2), past(9, 2, 20, 1), past(9, 1, 10, 1),
  past(8, 2, 7, 3), past(8, 1, 5), past(7, 2, 7, 5), past(7, 1, 3),
  past(6, 2, 3), past(6, 1, 3), past(5, 2, 2), past(5, 1, 5, 7),
  past(4, 2, 5, 10), past(4, 1, 2), past(3, 2, 2), past(3, 1, 2),
];

export type VolumeAward = Tier & { times: number; rounds: PastRound[] };
/** Times each volume tier was earned, highest tier first. */
export function volumeAwards(history: PastRound[]): VolumeAward[] {
  return [...V2_TIERS].reverse().map((tier) => {
    const rounds = history.filter((r) => r.tier === tier.threshold);
    return { ...tier, times: rounds.length, rounds };
  });
}

export type RankFinish = { rank: number; times: number; rounds: PastRound[] };
/** Times each Top 10 place was earned, 1st to 10th. */
export function top10Finishes(history: PastRound[]): RankFinish[] {
  return Array.from({ length: 10 }, (_, i) => {
    const rounds = history.filter((r) => r.rank === i + 1);
    return { rank: i + 1, times: rounds.length, rounds };
  });
}

export const highestAward = (history: PastRound[]) => volumeAwards(history).find((a) => a.times > 0) ?? null;
export const bestFinish = (history: PastRound[]) => top10Finishes(history).find((f) => f.times > 0) ?? null;
export const totalTimes = (rows: { times: number }[]) => rows.reduce((sum, r) => sum + r.times, 0);
