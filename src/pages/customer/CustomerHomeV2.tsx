import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pin, PinOff, SlidersHorizontal, ChevronDown, CreditCard, Calculator, Trophy, Wallet, Badge, HelpCircle } from "lucide-react";
import NotificationInbox from "@/components/customer/NotificationInbox";
import CustomerLayout from "@/components/customer/CustomerLayout";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { PointsAmount } from "@/components/PointsAmount";
import { faceValueLabel } from "@/lib/cardCurrency";
import { cardImageFor } from "@/lib/cardRateImages";
import { CardImage } from "@/components/customer/CardImage";
import { cardPalette, CardIcon, RateChart, RateRow, type HomeRate } from "@/components/customer/home/HomeRateParts";
import { cardValues, customerRates, findCustomerRate, filterCustomerRates, type RateSort } from "@/lib/customerRateCatalog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import HomeSheets, { type HomeSheet } from "@/components/customer/home/HomeSheets";
import RateFilterSheets from "@/components/customer/home/RateFilterSheets";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import HomeTour from "@/components/customer/home/HomeTour";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";

export default function CustomerHomeV2() {
 const { navigate } = useCustomerNavigation();
 const [params,setParams]=useSearchParams();
 const card=params.get("card") === "all" ? "iTunes US" : params.get("card") || "iTunes US";
 const requestedCurrency=params.get("currency") || "USD";
 const format=params.get("type") || "Physical";
 const period=["1D","7D","30D","90D"].includes(params.get("period") || "") ? params.get("period")! : "30D";
 const rate=findCustomerRate(card,requestedCurrency,format);
 const currency=rate.currency;
 const amounts=cardValues(rate.card,currency,rate.format);
 const requestedAmount=Number(params.get("amount") || 100);
 const amount=amounts.includes(requestedAmount) ? requestedAmount : amounts.includes(100) ? 100 : amounts[0] ?? 100;
 const homeRates=customerRates();
 const sort:RateSort=["high","low"].includes(params.get("sort") || "") ? params.get("sort") as RateSort : "default";
 const linked=params.get("ratesMode") === "linked";
 const listCurrency=params.get("ratesCurrency") || "";
 const visibleRates=filterCustomerRates(homeRates,linked ? {card:rate.card,currency,format:rate.format,faceValue:amount,sort} : {currency:listCurrency || undefined,sort});
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [filterSheet,setFilterSheet]=useState<"sort" | "currency" | null>(null);
 const applyFilter=(key:string,value:string)=>{setParams(prev=>{const next=new URLSearchParams(prev);if(value) next.set(key,value);else next.delete(key);return next;});setFilterSheet(null);};
 const toggleLinked=()=>{setFilterSheet(null);setParams(prev=>{const next=new URLSearchParams(prev);if(linked) next.delete("ratesMode");else next.set("ratesMode","linked");return next;});};
 const [sheet,setSheet]=useState<HomeSheet | null>(null);
 const [sale,setSale]=useState<HomeRate>(rate);
 const [trendOpen,setTrendOpen]=useState(true);
 const [tour,setTour]=useState<number | null>(()=>readLocalValue("v2_home_tour_done") ? null : -1);
 const finishTour=()=>{setTour(null);writeLocalValue("v2_home_tour_done","1");};
 const apply=(value:string)=>{setParams(prev=>{const p=new URLSearchParams(prev);p.set(sheet === "amount" ? "amount" : sheet === "card" ? "card" : sheet === "currency" ? "currency" : "type",value);return p;});setSheet(null);};
 const sell=(r:HomeRate)=>{setSale(r);setSheet("agent");};
 const actions=[{name:"Sell Cards",icon:CreditCard,run:()=>navigate("/customer/sell-v2")},{name:"Rewards",icon:Badge,run:()=>navigate("/customer/rewards")},{name:"Leaderboard",icon:Trophy,run:()=>navigate("/customer/ranking")},{name:"Wallet",icon:Wallet,run:()=>navigate("/customer/me",{state:{openWallet:true}})},{name:"Calculator",icon:Calculator,run:()=>navigate("/customer/sell-v2")}];
 return <CustomerLayout><main className="v2-home space-y-4 p-5"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className="min-w-0 text-xl font-bold tracking-tight">Gift card rates</h1><div className="flex shrink-0 items-center gap-2"><NotificationInbox /></div></header><div className="grid grid-cols-[1.4fr_0.8fr_0.9fr] gap-2" data-v2-tour="selectors">{[{id:"card" as const,label:"Gift card",value:rate.card},{id:"currency" as const,label:"Currency",value:currency},{id:"format" as const,label:"Card type",value:rate.format}].map(s=><button key={s.id} onClick={()=>setSheet(s.id)} aria-label={`Select ${s.label}`} className="flex min-w-0 items-center gap-2 rounded-xl border bg-card px-2.5 py-2 text-left">{s.id === "card" && <CardIcon card={rate.card} small/>}<span className="min-w-0 flex-1"><span className="block text-[10px] text-muted-foreground">{s.label}</span><span className="block truncate text-sm font-semibold">{s.value}</span></span><ChevronDown className="h-3.5 w-3.5 shrink-0"/></button>)}</div><section aria-label="Selected card rate" data-card-palette={cardImageFor(rate.card).trendShade} style={cardPalette(rate.card)} className="v2-price-card !rounded-[20px] !p-3">
  <Collapsible open={trendOpen} onOpenChange={setTrendOpen} data-v2-tour="trend">
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <CardImage card={rate.card} size={40} className="shadow-sm" />
        <div className="min-w-0">
          <p className="text-[10px] text-muted-foreground">Estimated points</p>
          <PointsAmount value={rate.rate * amount} className="font-heading text-[24px] font-bold tracking-tight min-[420px]:text-[28px]" iconClassName="h-5 w-5 text-accent" />
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end">
      <div className="flex items-center gap-1">
      <button type="button" aria-label="Card amount" aria-haspopup="dialog" aria-expanded={sheet === "amount"} onClick={()=>setSheet("amount")} className="flex h-8 min-w-[72px] items-center justify-between gap-1 rounded-lg border bg-card px-2 py-1 text-xs font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {faceValueLabel(currency,amount)}<ChevronDown className="h-3.5 w-3.5" />
      </button>
      <button type="button" aria-label="Pin rates to chart" aria-pressed={linked} onClick={toggleLinked} className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${linked ? "border-accent/30 bg-accent/10 text-accent" : "bg-card text-muted-foreground"}`}>
        {linked ? <PinOff className="h-3.5 w-3.5"/> : <Pin className="h-3.5 w-3.5"/>}{linked ? "Unpin" : "Pin"}
      </button>
      </div>
      <CollapsibleTrigger className="mt-0.5 flex min-h-8 items-center justify-end gap-1 rounded-lg px-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span>{trendOpen ? "Hide chart" : "Show chart"}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${trendOpen ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      </div>
    </div>
      <CollapsibleContent className="mt-3 border-t border-border/50 pt-1">
    <div className="mt-2 flex items-center justify-between gap-2">
      <span className="inline-flex items-center flex-wrap gap-1 rounded-full bg-accent/10 px-2 py-1 text-[10px] text-accent"><span className="font-semibold">↗ {rate.card.startsWith("Amazon") ? "1.8" : "2.4"}%</span> past {period === "1D" ? "day" : `${period.slice(0, -1)} days`}</span>
      <div className="flex rounded-xl border bg-card p-1" aria-label="Price trend period">{["1D","7D","30D","90D"].map(p=><button key={p} aria-pressed={period===p} onClick={()=>setParams(prev=>{const next=new URLSearchParams(prev);next.set("period",p);return next;})} className={`min-h-9 min-w-9 rounded-lg px-2 py-1.5 text-xs ${period===p ? "bg-accent font-semibold text-primary-foreground" : "text-muted-foreground"}`}>{p}</button>)}</div>
    </div>
    <RateChart card={rate.card} period={period} rate={rate.rate} currency={currency}/>
      </CollapsibleContent>
    </Collapsible>
  <button data-v2-tour="sell" className="v2-home-primary mt-2 !min-h-11 !rounded-xl !py-2.5 !text-sm" onClick={()=>sell(rate)}><CreditCard className="h-5 w-5"/>Sell {rate.card} Card</button>
</section><div className="grid grid-cols-3 gap-x-2 gap-y-3 min-[420px]:grid-cols-5">{actions.map(a=><button key={a.name} onClick={a.run} className="flex min-h-[88px] min-w-0 flex-col items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent/15 bg-card text-accent"><a.icon className="h-7 w-7"/></span><span className="text-[14px] font-semibold leading-5 tracking-tight">{a.name}</span></button>)}</div><section data-v2-tour="rates">
  <div className="mb-2 flex items-center justify-between gap-2">
    <h2 className="text-base font-bold">Live Card Rates</h2>
    <div className="flex items-center gap-1">
      <button aria-label="Rate filters" onClick={()=>setFiltersOpen(true)} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${sort!=="default" || (!linked && listCurrency) ? "bg-accent/10 text-accent" : "text-muted-foreground"}`}><SlidersHorizontal className="h-4 w-4"/></button>
      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}><DialogContent className="v2-home-sheet gap-3"><DialogTitle>Rate filters</DialogTitle><DialogDescription>{linked ? "Sort offers linked to the chart." : "Filter and sort all gift card offers."}</DialogDescription>
        <button role="menuitem" className="min-h-12 rounded-xl border p-3 text-left text-sm font-semibold" onClick={()=>{setFiltersOpen(false);setFilterSheet("sort");}}>Sort by price</button>
        {!linked && <button role="menuitem" className="min-h-12 rounded-xl border p-3 text-left text-sm font-semibold" onClick={()=>{setFiltersOpen(false);setFilterSheet("currency");}}>Filter by currency</button>}
        {(sort!=="default" || (!linked && listCurrency)) && <button role="menuitem" className="min-h-12 rounded-xl border p-3 text-left text-sm" onClick={()=>{setFiltersOpen(false);setParams(prev=>{const next=new URLSearchParams(prev);next.delete("sort");if(!linked) next.delete("ratesCurrency");return next;});}}>Clear rate filters</button>}
      </DialogContent></Dialog>
    </div>
  </div>
  <div className="mb-3 flex items-center gap-2">
    {linked && <span className="shrink-0 text-[11px] font-medium text-accent">Linked Mode</span>}
    <p className="text-[11px] text-muted-foreground">Rates are refreshed every minute.</p>
  </div>
  {linked && <p className="mb-3 text-xs text-muted-foreground">Following {rate.card} · {currency} · {rate.format} · {faceValueLabel(currency,amount)}</p>}
  {!linked && listCurrency && <p className="mb-3 text-xs text-muted-foreground">Currency: {listCurrency}</p>}
  <div className="space-y-3" role="region" aria-label="Live card offers">{visibleRates.map(r=><RateRow key={r.id} rate={r} onClick={()=>sell(r)}/>)}{!visibleRates.length && <p className="rounded-xl border p-4 text-sm text-muted-foreground">No rates match this selection.</p>}</div>
</section><button onClick={()=>setTour(-1)} className="flex items-center gap-1.5 text-xs text-muted-foreground"><HelpCircle className="h-3.5 w-3.5"/>Take a quick tour</button></main>{sheet && <HomeSheets key={sheet} selectedCard={rate.card} amount={amount} sheet={sheet} rate={sheet === "agent" ? sale : rate} currency={sheet === "agent" ? sale.currency : currency} onClose={()=>setSheet(null)} onApply={apply} onChat={agent=>{setSheet(null);navigate("/customer/chat",{state:{v2Rate:sale,v2Agent:agent}});}}/>}{filterSheet && <RateFilterSheets key={filterSheet} sheet={filterSheet} sort={sort} currency={listCurrency} currencies={[...new Set(homeRates.map(r=>r.currency))]} directionsOnly onClose={()=>setFilterSheet(null)} onApply={value=>applyFilter(filterSheet === "sort" ? "sort" : "ratesCurrency",value)}/>} {tour!==null && <HomeTour step={tour} onSkip={finishTour} onNext={()=>tour===4 ? finishTour() : setTour(tour+1)}/>}</CustomerLayout>;
}
