import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Star, CalendarClock, Info, Pin, PinOff, ChevronDown, CreditCard, Calculator, Trophy, Wallet, Badge, HelpCircle, LayoutGrid, ListFilter } from "lucide-react";
import CardFavoriteStar from "@/components/customer/CardFavoriteStar";
import NotificationInbox from "@/components/customer/NotificationInbox";
import CustomerLayout from "@/components/customer/CustomerLayout";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { PointsAmount } from "@/components/PointsAmount";
import { faceValueLabel } from "@/lib/cardCurrency";
import { cardImageFor } from "@/lib/cardRateImages";
import { CardImage } from "@/components/customer/CardImage";
import { CardUnavailablePrompt, CardUnavailableSheet } from "@/components/customer/CardUnavailable";
import { cardPalette, CardIcon, RateChart, RateRow, type HomeRate } from "@/components/customer/home/HomeRateParts";
import { cardValues, customerRates, findCustomerRate, filterCustomerRates, cardHasCurrency } from "@/lib/customerRateCatalog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import RateListFilterModal, { type RateListFilter } from "@/components/customer/home/RateListFilterModal";
import HomeSheets, { type HomeSheet } from "@/components/customer/home/HomeSheets";
import HomeTour from "@/components/customer/home/HomeTour";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";
import AlertsSalesSheet from "@/components/customer/AlertsSalesSheet";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";

export function RefreshCountdown() {
 const [seconds,setSeconds]=useState(60);
 useEffect(()=>{
  const timer=window.setInterval(()=>setSeconds(value=>value <= 1 ? 60 : value-1),1000);
  return ()=>window.clearInterval(timer);
 },[]);
 return <span role="timer" aria-live="off" className="shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">Refresh in {seconds}s</span>;
}

export default function CustomerHomeV2() {
 const { navigate } = useCustomerNavigation();
 const [params,setParams]=useSearchParams();
 const card=params.get("card") === "all" ? "iTunes US" : params.get("card") || "iTunes US";
 const requestedCurrency=params.get("currency") || "USD";
 const format=params.get("type") || "Physical";
 const period=["1D","7D","30D","90D"].includes(params.get("period") || "") ? params.get("period")! : "30D";
 const rate=findCustomerRate(card,requestedCurrency,format);
 const noCurrency=!cardHasCurrency(card);
 const currency=rate.currency;
 const amounts=cardValues(rate.card,currency,rate.format);
 const requestedAmount=Number(params.get("amount") || 100);
 const amount=amounts.includes(requestedAmount) ? requestedAmount : amounts.includes(100) ? 100 : amounts[0] ?? 100;
 const homeRates=customerRates();
 const linked=params.get("ratesMode") === "linked";
 const listCurrency=params.get("ratesCurrency") || "all";
 const listCard=params.get("ratesCard") || "all";
 const sort=params.get("sort") === "low" ? "low" : params.get("sort") === "high" ? "high" : "default";
 const setListFilter=(key:string,value:string)=>setParams(prev=>{const next=new URLSearchParams(prev);if(value === "all" || value === "default") next.delete(key);else next.set(key,value);return next;});
 const visibleRates=filterCustomerRates(homeRates,linked ? {card:rate.card,currency,format:rate.format,faceValue:amount,sort} : {card:listCard,currency:listCurrency === "all" ? undefined : listCurrency,sort}).filter(r=>cardHasCurrency(r.card));
 const unavailableListCard=linked ? (noCurrency ? card : null) : listCard !== "all" && !cardHasCurrency(listCard) ? listCard : null;
 const toggleLinked=()=>{setParams(prev=>{const next=new URLSearchParams(prev);if(linked) next.delete("ratesMode");else next.set("ratesMode","linked");return next;});};
 const [listFilter,setListFilterModal]=useState<RateListFilter | null>(null);
 const [sheet,setSheet]=useState<HomeSheet | null>(null);
 const [unavailableCard,setUnavailableCard]=useState<string | null>(()=>noCurrency ? card : unavailableListCard);
 const [sale,setSale]=useState<HomeRate>(rate);
 const [trendOpen,setTrendOpen]=useState(true);
 const [planning,setPlanning]=useState(false);
 const [tour,setTour]=useState<number | null>(()=>readLocalValue("v2_home_tour_done") ? null : -1);
 const finishTour=()=>{setTour(null);writeLocalValue("v2_home_tour_done","1");};
 const apply=(value:string)=>{setParams(prev=>{const p=new URLSearchParams(prev);p.set(sheet === "amount" ? "amount" : sheet === "card" ? "card" : sheet === "currency" ? "currency" : "type",value);return p;});setSheet(null);if(sheet === "card" && !cardHasCurrency(value)) setUnavailableCard(value);};
 const sell=(r:HomeRate)=>{setSale(r);setSheet("agent");};
 const actions=[{name:"Sell Cards",icon:CreditCard,run:()=>navigate("/customer/sell-v2")},{name:"Rewards",icon:Badge,run:()=>navigate("/customer/rewards")},{name:"Leaderboard",icon:Trophy,run:()=>navigate("/customer/ranking")},{name:"Wallet",icon:Wallet,run:()=>navigate("/customer/me",{state:{openWallet:true}})},{name:"Calculator",icon:Calculator,run:()=>navigate("/customer/sell-v2")}];
 return <CustomerLayout><main className="v2-home space-y-4 p-5"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className="min-w-0 text-xl font-bold tracking-tight">Gift card rates</h1><div className="flex shrink-0 items-center gap-2"><button type="button" aria-label="Favorite Cards" onClick={()=>navigate(`/customer/favorites-v2?returnTo=${encodeURIComponent(`/customer/home-v2?${params}`)}`)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-card text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Star className="h-5 w-5" /></button><button type="button" aria-label="Alerts & scheduled sales" title="Alerts & scheduled sales" aria-haspopup="dialog" aria-expanded={planning} onClick={()=>setPlanning(true)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-card text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><CalendarClock className="h-5 w-5" /></button><NotificationInbox /></div></header><div className="grid grid-cols-[1.4fr_0.8fr_0.9fr] gap-2" data-v2-tour="selectors">{[{id:"card" as const,label:"Gift card",value:rate.card},{id:"currency" as const,label:"Currency",value:noCurrency ? "No currency" : currency},{id:"format" as const,label:"Card type",value:noCurrency ? "Unavailable" : rate.format}].map(s=><button key={s.id} type="button" disabled={noCurrency && s.id !== "card"} onClick={()=>setSheet(s.id)} aria-label={`Select ${s.label}`} className="flex min-w-0 items-center gap-2 rounded-xl border bg-card px-2.5 py-2 text-left disabled:cursor-not-allowed disabled:opacity-60">{s.id === "card" && <CardIcon card={rate.card} small/>}<span className="min-w-0 flex-1"><span className="block text-[10px] text-muted-foreground">{s.label}</span><span className="block truncate text-sm font-semibold">{s.value}</span></span>{!(noCurrency && s.id !== "card") && <ChevronDown className="h-3.5 w-3.5 shrink-0"/>}</button>)}</div>{noCurrency ? <CardUnavailablePrompt card={card} onContact={()=>setUnavailableCard(card)} /> : <section aria-label="Selected card rate" data-card-palette={cardImageFor(rate.card).trendShade} style={cardPalette(rate.card)} className="v2-price-card !rounded-[20px] !p-3">
  <Collapsible open={trendOpen} onOpenChange={setTrendOpen} data-v2-tour="trend">
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <CardImage card={rate.card} size={40} className="shrink-0 shadow-sm" />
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
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label="About pinning rates" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </DialogTrigger>
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle>What does Pin do?</DialogTitle>
            <DialogDescription>Pin links Live Card Rates to the card selected in the trends section.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p><strong className="text-foreground">When pinned:</strong> the list only shows offers matching your selected card, currency, card type and amount. Changing these selections updates the list automatically.</p>
            <p>You can still sort by price.</p>
            <p><strong className="text-foreground">Tap Unpin</strong> to restore your separate card and currency filters below Live Card Rates.</p>
          </div>
          <DialogClose className="v2-home-primary !min-h-11 !rounded-xl !text-sm">Got it</DialogClose>
        </DialogContent>
      </Dialog>
      </div>
      <div className="mt-0.5 flex items-center justify-end gap-1">
      <CardFavoriteStar card={rate.card} currency={currency} compact />
      <CollapsibleTrigger className="flex min-h-8 items-center justify-end gap-1 rounded-lg px-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span>{trendOpen ? "Hide chart" : "Show chart"}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${trendOpen ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      </div>
      </div>
    </div>
      <CollapsibleContent className="mt-1 border-t border-border/50 pt-1">
    <div className="mt-1 flex items-center justify-between gap-2">
      <span className="inline-flex items-center flex-wrap gap-1 rounded-full bg-accent/10 px-2 py-1 text-[10px] text-accent"><span className="font-semibold">↗ {rate.card.startsWith("Amazon") ? "1.8" : "2.4"}%</span> past {period === "1D" ? "day" : `${period.slice(0, -1)} days`}</span>
      <div className="flex rounded-xl border bg-card p-1" aria-label="Price trend period">{["1D","7D","30D","90D"].map(p=><button key={p} aria-pressed={period===p} onClick={()=>setParams(prev=>{const next=new URLSearchParams(prev);next.set("period",p);return next;})} className={`min-h-9 min-w-9 rounded-lg px-2 py-1.5 text-xs ${period===p ? "bg-accent font-semibold text-primary-foreground" : "text-muted-foreground"}`}>{p}</button>)}</div>
    </div>
    <RateChart compact card={rate.card} period={period} rate={rate.rate} currency={currency}/>
      </CollapsibleContent>
    </Collapsible>
  <button data-v2-tour="sell" className="v2-home-primary mt-2 !min-h-11 !rounded-xl !py-2.5 !text-sm" onClick={()=>sell(rate)}><CreditCard className="h-5 w-5"/>Sell {rate.card} Card</button>
</section>}<div className="grid grid-cols-3 gap-x-2 gap-y-3 min-[420px]:grid-cols-5">{actions.map(a=><button key={a.name} onClick={a.run} className="flex min-h-[88px] min-w-0 flex-col items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent/15 bg-card text-accent"><a.icon className="h-7 w-7"/></span><span className="text-[14px] font-semibold leading-5 tracking-tight">{a.name}</span></button>)}</div><section data-v2-tour="rates">
  <div className="mb-2 flex flex-wrap items-center gap-2">
    <h2 className="mr-auto text-base font-bold">Live Card Rates</h2>
    <RefreshCountdown />
  </div>
  <div className="mb-3 grid grid-cols-[1.15fr_1fr_1fr] gap-2">
    <button type="button" aria-label="Filter rates by gift card" aria-haspopup="dialog" disabled={linked} onClick={()=>setListFilterModal("card")} className="flex h-11 min-w-0 items-center gap-1 rounded-xl border border-accent/30 bg-accent/10 px-2 text-xs font-semibold text-accent disabled:opacity-50"><LayoutGrid className="h-4 w-4 shrink-0"/><span className="min-w-0 flex-1 truncate text-left">{linked ? rate.card : listCard === "all" ? "All cards" : listCard}</span><ChevronDown className="h-3.5 w-3.5 shrink-0"/></button>
    <button type="button" aria-label="Filter rates by currency" aria-haspopup="dialog" disabled={linked || Boolean(unavailableListCard)} onClick={()=>setListFilterModal("currency")} className="flex h-11 min-w-0 items-center gap-1 rounded-xl border bg-card px-2 text-xs font-semibold disabled:opacity-50"><span className="min-w-0 flex-1 truncate text-left">{unavailableListCard ? "No currency" : linked ? currency : listCurrency === "all" ? "Currency" : listCurrency}</span><ChevronDown className="h-3.5 w-3.5 shrink-0"/></button>
    <button type="button" aria-label="Sort rates by price" aria-haspopup="dialog" onClick={()=>setListFilterModal("price")} className="flex h-11 min-w-0 items-center gap-1 rounded-xl border bg-card px-2 text-xs font-semibold"><ListFilter className="h-4 w-4 shrink-0"/><span className="min-w-0 flex-1 truncate text-left">{sort === "high" ? "High to low" : sort === "low" ? "Low to high" : "Price"}</span><ChevronDown className="h-3.5 w-3.5 shrink-0"/></button>
  </div>
  {linked && <p className="mb-2 text-[11px] font-medium text-accent">Pinned Card</p>}
  {unavailableListCard ? <CardUnavailablePrompt card={unavailableListCard} className="mt-0" onContact={()=>setUnavailableCard(unavailableListCard)} /> : <div className="space-y-3" role="region" aria-label="Live card offers">{visibleRates.map(r=><RateRow key={r.id} rate={r} onClick={()=>sell(r)}/>)}{!visibleRates.length && <p className="rounded-xl border p-4 text-sm text-muted-foreground">No rates match this selection.</p>}</div>}
</section><button onClick={()=>setTour(-1)} className="flex items-center gap-1.5 text-xs text-muted-foreground"><HelpCircle className="h-3.5 w-3.5"/>Take a quick tour</button></main>{listFilter === "currency" && <HomeSheets sheet="currency" currencyFilter allCards={listCard === "all"} rate={findCustomerRate(listCard === "all" ? rate.card : listCard,listCurrency === "all" ? "USD" : listCurrency,"Physical")} currency={listCurrency} onClose={()=>setListFilterModal(null)} onApply={value=>{setParams(prev=>{const next=new URLSearchParams(prev);if(value === "all") next.delete("ratesCurrency");else next.set("ratesCurrency",value);next.delete("ratesAmount");return next;});setListFilterModal(null);}} onChat={()=>{}}/>}{listFilter && listFilter !== "currency" && <RateListFilterModal filter={listFilter} card={listCard} sort={sort} onClose={()=>setListFilterModal(null)} onApply={value=>{if(listFilter === "card"){setParams(prev=>{const next=new URLSearchParams(prev);if(value === "all") next.delete("ratesCard");else next.set("ratesCard",value);next.delete("ratesAmount");return next;});if(value !== "all" && !cardHasCurrency(value)) setUnavailableCard(value);}else setListFilter("sort",value);setListFilterModal(null);}}/>}{planning && <AlertsSalesSheet rate={rate} amount={amount} onClose={()=>setPlanning(false)} />}{unavailableCard && <CardUnavailableSheet card={unavailableCard} onClose={()=>setUnavailableCard(null)} onChat={agent=>{const selectedCard=unavailableCard;setUnavailableCard(null);navigate("/customer/chat",{state:{v2Card:selectedCard,v2Agent:agent}});}}/>}{sheet && <HomeSheets key={sheet} selectedCard={rate.card} amount={amount} sheet={sheet} rate={sheet === "agent" ? sale : rate} currency={sheet === "agent" ? sale.currency : currency} onClose={()=>setSheet(null)} onApply={apply} onSellNow={()=>{const values=cardValues(sale.card,sale.currency,sale.format);const value=values.includes(amount) ? amount : values.includes(100) ? 100 : values[0] ?? 100;setSheet(null);navigate("/customer/sell-v2",{state:{directSaleRate:sale,directSaleAmount:value}});}} onChat={agent=>{setSheet(null);navigate("/customer/chat",{state:{v2Rate:sale,v2Agent:agent}});}}/>}{tour!==null && !unavailableCard && <HomeTour step={tour} onSkip={finishTour} onNext={()=>tour===4 ? finishTour() : setTour(tour+1)}/>}</CustomerLayout>;
}
