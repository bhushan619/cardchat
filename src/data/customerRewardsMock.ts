export type RewardEntry = {
  id: string;
  type: "ranking" | "referral";
  amount: number;
  description: string;
  date: string;
  invitedAlias?: string;
};

export const rewardHistory: RewardEntry[] = [
  { id: "RW-005", type: "ranking", amount: 10000, description: "Ranking reward — Rank #18", date: "Mar 31, 2026" },
  { id: "RW-006", type: "referral", amount: 500, description: "Referral — invited K9M2BL", invitedAlias: "K9M2BL", date: "Mar 20, 2026" },
  { id: "RW-011", type: "referral", amount: 500, description: "Referral — invited D3F9RX", invitedAlias: "D3F9RX", date: "Mar 10, 2026" },
  { id: "RW-013", type: "ranking", amount: 20000, description: "Ranking reward — Rank #14", date: "Feb 28, 2026" },
  { id: "RW-014", type: "referral", amount: 500, description: "Referral — invited W8T4FJ", invitedAlias: "W8T4FJ", date: "Feb 15, 2026" },
  { id: "RW-015", type: "ranking", amount: 10000, description: "Ranking reward — Rank #17", date: "Jan 31, 2026" },
];

// Prototype: referral codes whose owner has already reached the invite limit.
// Any code entered here triggers the "invalid referral code" modal.
export const LIMIT_REACHED_CODES = ["FULL00", "LMT999"];
