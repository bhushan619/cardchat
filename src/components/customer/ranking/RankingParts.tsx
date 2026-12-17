import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { POINT_GLYPH } from "@/components/customer/sell/SellParts";
import { cn } from "@/lib/utils";

export function PointMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden>
      <path d={POINT_GLYPH} />
    </svg>
  );
}

/** Coloured place chip for the Top 10; a plain number below that. */
export function RankBadge({ rank, large }: { rank: number; large?: boolean }) {
  if (rank > 10) {
    return (
      <span className="inline-flex h-7 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-semibold tabular-nums">
        {rank}
      </span>
    );
  }
  return (
    <span
      aria-label={`Rank ${rank}`}
      className={cn(
        `rank-chip rank-chip-${rank} shrink-0`,
        large ? "h-12 w-[4.5rem] rounded-xl pl-4 text-2xl" : "h-7 w-11 rounded-lg pl-2.5 text-[15px]",
        rank === 10 && !large && "pl-1.5",
      )}
    >
      {rank}
    </span>
  );
}

/** Volume tier card: darker with each tier, level 0 (2M) to 5 (20M). */
export function TierCard({ level, width = 40, label }: { level: number; width?: number; label?: string }) {
  return (
    <span aria-hidden className={`tier-card tier-card-${level} relative block shrink-0`} style={{ width, height: width * 0.7 }}>
      <span className="tier-card-back absolute inset-0 -translate-y-[8%] -rotate-[14deg]" />
      <span className="tier-card-front absolute inset-0 flex -rotate-6 items-center justify-center">
        {label
          ? <span className="font-heading font-bold" style={{ fontSize: width * 0.3 }}>{label}</span>
          : <PointMark className="h-[52%] w-[52%]" />}
      </span>
    </span>
  );
}

/** The gold-marked card artwork on the green leaderboard banners. */
export function LeaderCard({ width, className }: { width: number; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block shrink-0", className)} style={{ width, height: width * 0.62 }}>
      <span className="leader-card-back absolute inset-0 translate-x-[4%] -translate-y-[6%] rotate-[4deg]" />
      <span className="leader-card-front absolute inset-0 flex -rotate-[8deg] items-center justify-center">
        <PointMark className="h-[58%] w-[58%]" />
      </span>
    </span>
  );
}

export function ScreenHeader({ title, subtitle, backTo, right }: {
  title: string; subtitle?: string; backTo: string; right?: ReactNode;
}) {
  return (
    <header className="relative flex shrink-0 items-center gap-2 px-3 pb-3 pt-4">
      <Link to={backTo} aria-label="Back" className="rounded-full p-2 hover:bg-secondary">
        <ChevronLeft className="h-6 w-6" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-heading text-[22px] font-bold leading-tight tracking-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Segmented({ label, options }: { label: string; options: { to: string; text: string; active: boolean }[] }) {
  return (
    <div role="tablist" aria-label={label} className="mx-5 flex shrink-0 rounded-2xl bg-secondary p-1">
      {options.map((o) => (
        <Link
          key={o.text} to={o.to} replace role="tab" aria-selected={o.active}
          className={cn(
            "flex-1 rounded-xl py-2.5 text-center text-[15px] font-medium transition-colors",
            o.active ? "bg-card font-semibold text-accent shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.text}
        </Link>
      ))}
    </div>
  );
}

export const primaryPill =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 font-semibold text-accent-foreground transition-colors hover:bg-accent/90";
