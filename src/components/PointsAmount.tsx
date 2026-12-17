import { cn } from "@/lib/utils";

export const POINT_GLYPH =
  "M94.2562 23.8573 A48 48 0 0 0 6 50 A48 48 0 0 0 15.4648 78.6188 L7.5 96.5 L25.3812 88.5352 A48 48 0 0 0 94.2562 76.1427 L84.6953 69.9338 A36.6 36.6 0 1 1 84.6953 30.0662 Z M77.9021 34.4778 A28.5 28.5 0 1 0 77.9021 65.5222 L68.6767 59.5312 A17.5 17.5 0 1 1 68.6767 40.4688 Z";

/** The CardChat points mark from the Figma design. */
export function PointMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden="true">
      <path d={POINT_GLYPH} />
    </svg>
  );
}

export const formatPoints = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** Chart labels use a lowercase k and round to the nearest thousand: 90,100 → 90k; 119,500 → 120k. */
export function formatCompactPoints(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${parseFloat((value / 1_000_000).toFixed(2))}m`;
  if (Math.abs(value) >= 1_000) return `${Math.round(value / 1_000)}k`;
  return formatPoints(value);
}

export const pointsText = (value: number) => `${formatPoints(value)} points`;

type Props = {
  value: number | string | null;
  className?: string;
  iconClassName?: string;
  prefix?: string;
  plus?: boolean;
};

/** A numeric amount preceded by the points symbol, never a currency symbol. */
export function PointsAmount({ value, className, iconClassName, prefix, plus }: Props) {
  const numeric = typeof value === "number" ? formatPoints(value) : value === null ? "—" : value.replace(/^₦\s*/, "");
  const leading = `${prefix ?? ""}${plus ? "+" : ""}`;
  return (
    <span
      className={cn("inline-flex items-center gap-[0.12em] whitespace-nowrap tabular-nums align-middle", className)}
      aria-label={`${leading}${numeric} points`}
    >
      {leading && <span aria-hidden="true">{leading}</span>}
      <PointMark className={cn("h-[0.84em] w-[0.84em] shrink-0", iconClassName)} />
      <span aria-hidden="true">{numeric}</span>
    </span>
  );
}

export default PointsAmount;
