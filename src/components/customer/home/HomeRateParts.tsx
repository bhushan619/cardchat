import { useState } from "react";
import { ChevronRight, Crown } from "lucide-react";
import { CardImage } from "@/components/customer/CardImage";
import { cardImageFor, trendShadeVars } from "@/lib/cardRateImages";
import { formatCompactPoints, POINT_GLYPH, PointsAmount } from "@/components/PointsAmount";
import { CARD_CURRENCIES, faceValueLabel } from "@/lib/cardCurrency";
import { customerRates, type HomeRate } from "@/lib/customerRateCatalog";
export type { HomeRate } from "@/lib/customerRateCatalog";

export const homeRates = customerRates();
export const homeCurrencies = CARD_CURRENCIES.map(({ code, name, symbol }) => [code, name, symbol]);
/** The admin-chosen trend shade for a card, as variables for the rate section. */
export const cardPalette = (card: string) => trendShadeVars(cardImageFor(card).trendShade);
export function CardIcon({ card, small = false }: { card: string; small?: boolean }) {
  return <CardImage card={card} size={small ? 28 : 48} />;
}
export function RateRow({ rate, onClick, compact = false }: { rate: HomeRate; onClick?: () => void; compact?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const body = <><CardIcon card={rate.card} /><div className="min-w-0 flex-1 text-left"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">{rate.card}</span><span className="rounded-md bg-accent/10 px-1.5 py-0.5 text-[11px] font-medium text-accent">{rate.format}</span></div><p className="mt-1 text-xs text-muted-foreground">{rate.currency} · {rate.range}</p></div><div className="shrink-0 text-right"><p className="flex items-center justify-end gap-1 text-sm font-bold">{rate.vip && <span className="v2-rate-vip inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold"><Crown className="h-2.5 w-2.5" /> VIP</span>}<PointsAmount value={rate.rate} iconClassName="h-3.5 w-3.5 text-accent" /></p>{rate.vip && <p className="text-xs text-muted-foreground line-through"><PointsAmount value={rate.regularRate} /></p>}</div>{onClick && <ChevronRight className="h-4 w-4 text-muted-foreground" />}</>;
  return <article className="rounded-2xl border bg-card" aria-label={`${rate.card} ${rate.currency} ${rate.format} rate`}>
    {onClick ? <button onClick={onClick} aria-label={`Sell ${rate.card} ${rate.currency} ${rate.format} at ${rate.rate}`} className="v2-rate-row !border-0 hover:bg-accent/5">{body}</button> : <div className="v2-rate-row !border-0 bg-accent/5">{body}</div>}
    {!compact && rate.note && <div className="mx-3 border-t border-border/50 pb-3 pt-2"><p className={`text-[11px] leading-relaxed text-muted-foreground ${expanded ? "" : "line-clamp-2"}`}><span className="font-medium text-foreground">Note: </span>{rate.note}</p>{rate.note.length > 90 && <button className="mt-1 text-xs font-medium text-accent" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Read more"}</button>}</div>}
  </article>;
}

export function RateChart({ card, period, rate, currency, compact = false, preview = false }: { card: string; period: string; rate: number; currency: string; compact?: boolean; preview?: boolean }) {
  const [activeTrade, setActiveTrade] = useState<number | null>(null);
  const paths: Record<string, string> = {
    "1D": "M8 92 L40 80 L70 86 L103 64 L135 74 L169 49 L202 55 L235 31 L265 40 L294 19",
    "7D": "M8 96 L40 75 L70 88 L103 61 L135 67 L169 41 L202 72 L235 48 L265 29 L294 19",
    "30D": "M8 94 L18 90 L28 92 L38 86 L48 88 L58 77 L68 78 L78 66 L88 71 L98 80 L108 76 L118 82 L128 78 L138 80 L148 72 L158 69 L168 60 L178 47 L188 44 L198 56 L208 61 L218 76 L228 71 L238 59 L248 55 L258 43 L268 42 L278 30 L294 19",
    "90D": "M8 103 L40 94 L70 98 L103 77 L135 83 L169 58 L202 65 L235 45 L265 35 L294 19",
  };
  const trades = [
    { x: 88, y: 71, face: 200, total: 176800 },
    { x: 218, y: 76, face: 100, total: rate * 100 },
    { x: 278, y: 30, face: 200, total: rate * 200 },
  ];
  const trade = activeTrade === null ? null : trades[activeTrade];
  const axisTop = Math.round(rate * 100 / 1000) * 1000;
  return (
    <div className={compact ? "relative mt-1" : "relative mt-3"} aria-label={`${card} ${period} sample price trend`}>
      <svg viewBox={preview ? "0 0 305 118" : "0 0 348 138"} className={compact ? "h-28 w-full sm:h-32" : "w-full"} preserveAspectRatio={compact ? "none" : "xMidYMid meet"} role="group" aria-label={`${card} points trend; activate a diamond to view a sale`}>
        <defs>
          <linearGradient id="home-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--rate-trend-start))" stopOpacity=".14"/><stop offset="100%" stopColor="transparent"/></linearGradient>
          <linearGradient id="home-trend-line"><stop stopColor="hsl(var(--rate-trend-start))"/><stop offset="100%" stopColor="hsl(var(--rate-trend-end))"/></linearGradient>
        </defs>
        {[20,49,78,107].map(y => <line key={y} x1="5" x2="300" y1={y} y2={y} stroke="currentColor" opacity=".05"/>)}
        <path d={`${paths[period]} L294 112 L8 112 Z`} fill="url(#home-trend-fill)"/>
        <line x1="5" x2="298" y1="72" y2="72" stroke="hsl(var(--rate-marker))" strokeDasharray="4 3" opacity=".6"/>
        <path d={paths[period]} fill="none" stroke="url(#home-trend-line)" strokeWidth="2.2" strokeLinejoin="round"/>
        {trades.map((point, i) => (
          <g
            key={point.x} role={preview ? undefined : "button"} tabIndex={preview ? undefined : 0} aria-label={preview ? undefined : `Sold for ${faceValueLabel(currency, point.face)} at ${point.total.toLocaleString()} points`}
            className="cursor-pointer outline-none" onMouseEnter={() => !preview && setActiveTrade(i)} onMouseLeave={() => setActiveTrade(null)}
            onFocus={() => !preview && setActiveTrade(i)} onBlur={() => setActiveTrade(null)} onClick={() => !preview && setActiveTrade(i)}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveTrade(i); } if (event.key === "Escape") setActiveTrade(null); }}
          >
            <rect x={point.x - 9} y={point.y - 9} width="18" height="18" fill="transparent" />
            <rect x={point.x - 4} y={point.y - 4} width="8" height="8" rx="1" fill="hsl(var(--rate-marker))" stroke="hsl(var(--card))" strokeWidth="2" transform={`rotate(45 ${point.x} ${point.y})`}/>
          </g>
        ))}
        <circle cx="294" cy="19" r="4" fill="hsl(var(--rate-trend-end))" stroke="hsl(var(--card))" strokeWidth="2"/>
        {!preview && <>
          {[0,1,2].map((i) => (
            <g key={i} opacity=".6" aria-label={`${formatCompactPoints(axisTop - i * 1000)} points`}>
              <path d={POINT_GLYPH} transform={`translate(303 ${17 + i * 29}) scale(0.085)`} fill="currentColor" />
              <text x="315" y={25 + i * 29} fontSize="11" fill="currentColor">{formatCompactPoints(axisTop - i * 1000)}</text>
            </g>
          ))}
          <text x="5" y="133" fontSize="11" fill="currentColor" opacity=".6">17-Nov-2026</text><text x="124" y="133" fontSize="11" fill="currentColor" opacity=".6">25-Nov-2026</text><text x="237" y="133" fontSize="11" fill="currentColor" opacity=".6">17-Dec-2026</text>
        </>}
      </svg>
      {trade && (
        <div
          role="tooltip" data-testid="rate-trade-tooltip"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-[11px] font-medium text-background shadow-lg"
          style={{ left: `${Math.min(78, Math.max(22, trade.x / 3.48))}%`, top: `${Math.max(18, trade.y - 12) / 1.38}%` }}
        >
          Sold for {faceValueLabel(currency, trade.face)} at <PointsAmount value={trade.total} />
        </div>
      )}
    </div>
  );
}
