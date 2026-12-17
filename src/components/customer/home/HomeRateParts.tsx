import { useState } from "react";
import { ChevronRight, Music2 } from "lucide-react";
import { formatCompactPoints, POINT_GLYPH, PointsAmount } from "@/components/PointsAmount";
import { CARD_CURRENCIES, faceValueLabel } from "@/lib/cardCurrency";
import { formatDateTime } from "@/lib/dateTime";

export type HomeRate = { id: string; card: string; currency: string; format: string; rate: number; range: string; change: number; note: string };
export const homeRates: HomeRate[] = [
  { id: "itunes-code", card: "iTunes", currency: "USD", format: "E-Code", rate: 901, range: "10–2000", change: 0.1, note: "E-codes · Fast card · 14 digits" },
  { id: "itunes-physical", card: "iTunes", currency: "USD", format: "Physical", rate: 918, range: "100–500", change: 0.4, note: "Physical card · Receipt required" },
  { id: "itunes-large", card: "iTunes", currency: "USD", format: "E-Code", rate: 895, range: "2000–5000", change: -0.2, note: "E-codes · Large value card" },
  { id: "amazon-code", card: "Amazon", currency: "USD", format: "E-Code", rate: 1180, range: "5–2000", change: 0.3, note: "E-codes · Fast card" },
  { id: "amazon-physical", card: "Amazon", currency: "USD", format: "Physical", rate: 1195, range: "100–1000", change: 0.1, note: "Physical card · Receipt required" },
  { id: "amazon-large", card: "Amazon", currency: "USD", format: "E-Code", rate: 1170, range: "500–2000", change: -0.4, note: "E-codes · Large value card" },
  { id: "steam", card: "Steam", currency: "USD", format: "E-Code", rate: 840, range: "10–500", change: 0.2, note: "Digital code" },
  { id: "google", card: "Google Play", currency: "USD", format: "E-Code", rate: 780, range: "10–500", change: 0.1, note: "Digital code" },
  { id: "razer", card: "Razer Gold", currency: "USD", format: "E-Code", rate: 950, range: "10–500", change: 0.2, note: "Digital code" },
];
export const homeCurrencies = CARD_CURRENCIES.map(({ code, name, symbol }) => [code, name, symbol]);
export function CardIcon({ card, small = false }: { card: string; small?: boolean }) {
  return <span className={`v2-card-icon ${small ? "h-7 w-7" : "h-12 w-12"}`} aria-hidden="true">{card === "iTunes" ? <span className="v2-music-icon"><Music2 className={small ? "h-4 w-4" : "h-7 w-7"} /></span> : <span className={`v2-brand-icon ${small ? "text-base" : "text-3xl"}`}>{card === "Amazon" ? "a" : card === "Steam" ? "S" : card === "Google Play" ? "▷" : "●"}</span>}</span>;
}
export function RateRow({ rate, onClick, compact = false }: { rate: HomeRate; onClick?: () => void; compact?: boolean }) {
  const body = <><CardIcon card={rate.card} /><div className="min-w-0 flex-1 text-left"><div className="flex items-center gap-2"><span className="text-sm font-semibold">{rate.card}</span><span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${rate.format === "E-Code" ? "bg-blue-100 text-blue-600" : "bg-orange-100 text-orange-700"}`}>{rate.format}</span></div><p className="mt-1 text-[11px] text-muted-foreground">{rate.currency} · {rate.range}{!compact && ` · ${formatDateTime("2026-12-17T12:20:00Z")}`}</p></div><div className="shrink-0 text-right"><p className="flex items-center justify-end gap-1 text-sm font-bold"><PointsAmount value={rate.rate} iconClassName="h-3.5 w-3.5 text-accent" /></p><p className={`mt-1 text-[11px] ${rate.change >= 0 ? "text-success" : "text-destructive"}`}>{rate.change >= 0 ? "+" : ""}{rate.change}%</p></div>{onClick && <ChevronRight className="h-4 w-4 text-muted-foreground" />}</>;
  return onClick ? <button onClick={onClick} aria-label={`Sell ${rate.card} ${rate.currency} ${rate.format} at ${rate.rate}`} className="v2-rate-row hover:border-accent/50">{body}</button> : <div className="v2-rate-row bg-accent/5 border-accent/25">{body}</div>;
}
export function RateChart({ card, period, rate, currency }: { card: string; period: string; rate: number; currency: string }) {
  const amazon = card === "Amazon";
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
    <div className="relative mt-3" aria-label={`${card} ${period} sample price trend`}>
      <svg viewBox="0 0 348 138" className="w-full" role="group" aria-label={`${card} points trend; activate a diamond to view a sale`}>
        <defs>
          <linearGradient id="home-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={amazon ? "#ffad48" : "#e242cf"} stopOpacity=".14"/><stop offset="100%" stopColor="transparent"/></linearGradient>
          <linearGradient id="home-trend-line"><stop stopColor={amazon ? "#ffba16" : "#ff45a0"}/><stop offset="100%" stopColor={amazon ? "#f47826" : "#9932f0"}/></linearGradient>
        </defs>
        {[20,49,78,107].map(y => <line key={y} x1="5" x2="300" y1={y} y2={y} stroke="currentColor" opacity=".05"/>)}
        <path d={`${paths[period]} L294 112 L8 112 Z`} fill="url(#home-trend-fill)"/>
        <line x1="5" x2="298" y1="72" y2="72" stroke="#a678b7" strokeDasharray="4 3" opacity=".6"/>
        <path d={paths[period]} fill="none" stroke="url(#home-trend-line)" strokeWidth="2.2" strokeLinejoin="round"/>
        {trades.map((point, i) => (
          <g
            key={point.x} role="button" tabIndex={0} aria-label={`Sold for ${faceValueLabel(currency, point.face)} at ${point.total.toLocaleString()} points`}
            className="cursor-pointer outline-none" onMouseEnter={() => setActiveTrade(i)} onMouseLeave={() => setActiveTrade(null)}
            onFocus={() => setActiveTrade(i)} onBlur={() => setActiveTrade(null)} onClick={() => setActiveTrade(i)}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveTrade(i); } if (event.key === "Escape") setActiveTrade(null); }}
          >
            <rect x={point.x - 9} y={point.y - 9} width="18" height="18" fill="transparent" />
            <rect x={point.x - 4} y={point.y - 4} width="8" height="8" rx="1" fill="#8428b3" stroke="white" strokeWidth="2" transform={`rotate(45 ${point.x} ${point.y})`}/>
          </g>
        ))}
        <circle cx="294" cy="19" r="4" fill="#ff459f" stroke="white" strokeWidth="2"/>
        {[0,1,2].map((i) => (
          <g key={i} opacity=".6" aria-label={`${formatCompactPoints(axisTop - i * 1000)} points`}>
            <path d={POINT_GLYPH} transform={`translate(303 ${17 + i * 29}) scale(0.085)`} fill="currentColor" />
            <text x="315" y={25 + i * 29} fontSize="10" fill="currentColor">{formatCompactPoints(axisTop - i * 1000)}</text>
          </g>
        ))}
        <text x="5" y="133" fontSize="10" fill="currentColor" opacity=".6">17-Nov-2026</text><text x="124" y="133" fontSize="10" fill="currentColor" opacity=".6">25-Nov-2026</text><text x="237" y="133" fontSize="10" fill="currentColor" opacity=".6">17-Dec-2026</text>
      </svg>
      {trade && (
        <div
          role="tooltip" data-testid="rate-trade-tooltip"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-[10px] font-medium text-background shadow-lg"
          style={{ left: `${Math.min(78, Math.max(22, trade.x / 3.48))}%`, top: `${Math.max(18, trade.y - 12) / 1.38}%` }}
        >
          Sold for {faceValueLabel(currency, trade.face)} at <PointsAmount value={trade.total} />
        </div>
      )}
    </div>
  );
}
