import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, CreditCard, Calculator, Trophy, Wallet, Badge, HelpCircle } from "lucide-react";
import NotificationInbox from "@/components/customer/NotificationInbox";
import CustomerLayout from "@/components/customer/CustomerLayout";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { PointsAmount } from "@/components/PointsAmount";
import { faceValueLabel, perUnitLabel } from "@/lib/cardCurrency";
import { cardImageFor } from "@/lib/cardRateImages";
import { cardPalette, CardIcon, RateChart, RateRow, type HomeRate } from "@/components/customer/home/HomeRateParts";
import { customerRates, findCustomerRate } from "@/lib/customerRateCatalog";
import HomeSheets, { type HomeSheet } from "@/components/customer/home/HomeSheets";
import HomeTour from "@/components/customer/home/HomeTour";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";

export default function CustomerHomeV2() {
 const { navigate } = useCustomerNavigation();
 const [params,setParams]=useSearchParams();
 const card=params.get("card") || "iTunes US";
 const requestedCurrency=params.get("currency") || "USD";
 const format=params.get("type") || "Physical";
 const period=["1D","7D","30D","90D"].includes(params.get("period") || "") ? params.get("period")! : "30D";
 const rate=findCustomerRate(card,requestedCurrency,format);
 const currency=rate.currency;
 const homeRates=customerRates();
 const [sheet,setSheet]=useState<HomeSheet | null>(null);
 const [sale,setSale]=useState<HomeRate>(rate);
 const [tour,setTour]=useState<number | null>(()=>readLocalValue("v2_home_tour_done") ? null : -1);
 const finishTour=()=>{setTour(null);writeLocalValue("v2_home_tour_done","1");};
 const apply=(value:string)=>{setParams(prev=>{const p=new URLSearchParams(prev);p.set(sheet === "card" ? "card" : sheet === "currency" ? "currency" : "type",value);return p;});setSheet(null);};
 const sell=(r:HomeRate)=>{setSale(r);setSheet("agent");};
 const actions=[{name:"Sell Cards",icon:CreditCard,run:()=>navigate("/customer/sell-v2")},{name:"Rewards",icon:Badge,run:()=>navigate("/customer/rewards")},{name:"Leaderboard",icon:Trophy,run:()=>navigate("/customer/ranking")},{name:"Wallet",icon:Wallet,run:()=>navigate("/customer/me",{state:{openWallet:true}})},{name:"Calculator",icon:Calculator,run:()=>navigate("/customer/sell-v2")}];
 return <CustomerLayout><main className="v2-home space-y-4 p-5"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className="min-w-0 text-xl font-bold tracking-tight">Gift card rates</h1><div className="flex shrink-0 items-center gap-2"><NotificationInbox /></div></header><div className="grid grid-cols-[1.4fr_0.8fr_0.9fr] gap-2" data-v2-tour="selectors">{[{id:"card" as const,label:"Gift card",value:rate.card},{id:"currency" as const,label:"Currency",value:currency},{id:"format" as const,label:"Card type",value:rate.format}].map(s=><button key={s.id} onClick={()=>setSheet(s.id)} aria-label={`Select ${s.label}`} className="flex min-w-0 items-center gap-2 rounded-xl border bg-card px-2.5 py-2 text-left">{s.id === "card" && <CardIcon card={rate.card} small/>}<span className="min-w-0 flex-1"><span className="block text-[10px] text-muted-foreground">{s.label}</span><span className="block truncate text-sm font-semibold">{s.value}</span></span><ChevronDown className="h-3.5 w-3.5 shrink-0"/></button>)}</div><section data-card-palette={cardImageFor(rate.card).trendShade} style={cardPalette(rate.card)} className="v2-price-card"><div data-v2-tour="trend"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-accent">You'll receive for {faceValueLabel(currency, 100)}</p><p className="mt-0.5 flex items-center gap-1.5 text-[30px] font-bold leading-tight"><PointsAmount value={rate.rate * 100} iconClassName="h-7 w-7 text-accent" /></p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">≈ <PointsAmount value={rate.rate} iconClassName="h-3 w-3 text-accent" /> {perUnitLabel(currency)} · {rate.format}</p></div><div className="flex flex-col items-end gap-2"><CardIcon card={rate.card} small/><span className="rounded-full bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent">▲ {rate.card.startsWith("Amazon") ? "1.8" : "2.4"}% · {period}</span></div></div><div className="mt-3 flex items-center justify-end"><div className="flex rounded-xl border bg-card p-1" aria-label="Price trend period">{["1D","7D","30D","90D"].map(p=><button key={p} aria-pressed={period===p} onClick={()=>setParams(prev=>{const next=new URLSearchParams(prev);next.set("period",p);return next;})} className={`rounded-lg px-2.5 py-1 text-[11px] ${period===p ? "bg-accent font-semibold text-white" : "text-muted-foreground"}`}>{p}</button>)}</div></div><RateChart card={rate.card} period={period} rate={rate.rate} currency={currency}/></div><button data-v2-tour="sell" className="v2-home-primary mt-3" onClick={()=>sell(rate)}><CreditCard className="h-4 w-4"/>Sell {rate.card} Card</button></section><div className="grid grid-cols-3 gap-x-2 gap-y-3 min-[420px]:grid-cols-5">{actions.map(a=><button key={a.name} onClick={a.run} className="flex min-h-[88px] min-w-0 flex-col items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent/15 bg-card text-accent"><a.icon className="h-7 w-7"/></span><span className="text-[14px] font-semibold leading-5 tracking-tight">{a.name}</span></button>)}</div><section data-v2-tour="rates"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="shrink-0 text-base font-bold">Live Card Rates</h2><p className="max-w-[55%] text-right text-xs leading-4 text-muted-foreground">Rates are refreshed every minute.</p></div><div className="space-y-3">{homeRates.filter(r=>r.card===rate.card && r.currency===currency).map(r=><RateRow key={r.id} rate={r} onClick={()=>sell(r)}/>)}</div></section><button onClick={()=>setTour(-1)} className="flex items-center gap-1.5 text-xs text-muted-foreground"><HelpCircle className="h-3.5 w-3.5"/>Take a quick tour</button></main>{sheet && <HomeSheets key={sheet} sheet={sheet} rate={sheet === "agent" ? sale : rate} currency={currency} onClose={()=>setSheet(null)} onApply={apply} onChat={agent=>{setSheet(null);navigate("/customer/chat",{state:{v2Rate:{...sale,currency},v2Agent:agent}});}}/>}{tour!==null && <HomeTour step={tour} onSkip={finishTour} onNext={()=>tour===4 ? finishTour() : setTour(tour+1)}/>}</CustomerLayout>;
}
