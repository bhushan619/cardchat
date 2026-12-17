/** Platform withdrawal limits per transaction, in Naira. */
export const MIN_WITHDRAWAL = 8_000;
export const MAX_WITHDRAWAL = 790_000;

export const withdrawalLimitsLabel = `₦${MIN_WITHDRAWAL.toLocaleString()} and ₦${MAX_WITHDRAWAL.toLocaleString()}`;

export function withdrawalWithinLimits(amount: number): boolean {
  return Number.isFinite(amount) && amount >= MIN_WITHDRAWAL && amount <= MAX_WITHDRAWAL;
}
