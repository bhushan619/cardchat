import { useState } from "react";
import AlertsSalesSheet from "@/components/customer/AlertsSalesSheet";
import HomeSheets, { homeAgents } from "@/components/customer/home/HomeSheets";
import { faceValueLabel } from "@/lib/cardCurrency";
import { ArrowRight, Check, ChevronDown, CodeXml, CreditCard, Globe, Info, MessageCircleMore, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  buildQuote, brandName, currencyName, formatName, hasSellCurrency, isValidAmountText,
  sellCardName, sellCurrencies, SELL_BRANDS, SELL_CURRENCIES, SELL_FORMATS, type SellQuote,
} from "@/lib/sellFlow";
import { rateFormats } from "@/lib/customerRateCatalog";
import { BottomSheet, CardArt, QuoteHero, TopBar } from "./SellParts";

type Props = {
  quote: SellQuote;
  onQuote: (quote: SellQuote) => void;
  onBack: () => void;
  onOrders: () => void;
  onAgent: () => void;
  onSell: () => void;
  busy: boolean;
};

function UnavailableCard({ card }: { card: string }) {
  return (
    <section className="mt-6" aria-labelledby="unavailable-card-title">
      <div role="status" className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center">
        <Info className="mx-auto h-8 w-8 text-primary" />
        <h2 id="unavailable-card-title" className="mt-3 font-heading text-xl font-bold">Sorry, {card} is unavailable</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">There is no currency available for this card right now. Please contact one of our agents for help.</p>
      </div>
      <h3 className="mb-3 mt-5 text-sm font-semibold">Contact an agent</h3>
      <div className="space-y-2">
        {homeAgents.map((agent) => (
          <div key={agent.name} className="flex items-center gap-3 rounded-xl border bg-secondary p-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <User className="h-5 w-5" />
              <span className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card", agent.online ? "bg-success" : "bg-muted-foreground")} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{agent.name}</span>
              <span className="block text-xs text-muted-foreground">{agent.reply}</span>
            </span>
            <span className={cn("text-xs font-medium", agent.online ? "text-primary" : "text-muted-foreground")}>{agent.online ? "Online" : "Offline"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const AMOUNT_PRESETS = [25, 50, 100, 300, 500, 1000];

export default function SellCalculator({ quote, onQuote, onBack, onOrders, onAgent, onSell, busy }: Props) {
  const [planning, setPlanning] = useState(false);
  const [sheet, setSheet] = useState<"brand" | "currency" | "amount" | null>(null);
  const [amountText, setAmountText] = useState(() => quote.value ? String(quote.value) : "");
  const field = "flex h-[3.25rem] w-full items-center gap-2.5 rounded-xl border bg-secondary px-3 font-bold";
  const noCurrency = !hasSellCurrency(quote.brand);

  const pick = (next: SellQuote) => { onQuote(next); setSheet(null); };

  return (
    <>
      <TopBar title="Rate Calculator" onBack={onBack} onOrders={onOrders} marked={busy} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="mt-5 grid grid-cols-[1.08fr_1fr] gap-3">
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Gift card</p>
            <button type="button" aria-label="Gift card" onClick={() => setSheet("brand")} className={field}>
              <CardArt brand={quote.brand} width={42} />{brandName(quote)}<ChevronDown className="ml-auto h-4 w-4" />
            </button>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Currency</p>
            <button type="button" aria-label="Currency" disabled={noCurrency} onClick={() => setSheet("currency")} className={cn(field, noCurrency && "cursor-not-allowed whitespace-nowrap opacity-60")}>
              <Globe className="h-5 w-5" />{noCurrency ? "No currency" : currencyName(quote)}{!noCurrency && <ChevronDown className="ml-auto h-4 w-4" />}
            </button>
          </div>
        </div>
        {noCurrency ? (
          <UnavailableCard card={brandName(quote)} />
        ) : (
          <>
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-muted-foreground">Card format</p>
          <div role="radiogroup" aria-label="Card format" className="grid h-12 grid-cols-2 rounded-xl bg-secondary">
            {SELL_FORMATS.map((name, j) => {
              const available = rateFormats(brandName(quote), currencyName(quote)).includes(name);
              const Icon = j ? CodeXml : CreditCard;
              const active = j === quote.format;
              return (
                <button key={name} type="button" role="radio" aria-checked={active} disabled={!available}
                  onClick={() => onQuote(buildQuote(quote.brand, quote.value, j, quote.currency))}
                  className={cn("flex items-center justify-center gap-2 rounded-xl text-[15px] disabled:cursor-not-allowed disabled:opacity-40", active && "bg-primary/15 font-bold text-primary ring-1 ring-inset ring-primary")}>
                  <Icon className="h-5 w-5" />{name}
                </button>
              );
            })}
          </div>
          {rateFormats(brandName(quote), currencyName(quote)).length === 1 && (
            <p className="mt-2 text-xs text-muted-foreground">Only {SELL_FORMATS[quote.format]} is available for this card and currency.</p>
          )}
        </div>
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-muted-foreground">Choose amount range</p>
          <button type="button" aria-label="Choose amount range" aria-haspopup="dialog" aria-expanded={sheet === "amount"}
            onClick={() => setSheet("amount")} className={field}>
            {quote.value > 0 ? faceValueLabel(currencyName(quote), quote.value) : "Choose amount range"}
            <ChevronDown className="ml-auto h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">
          <label htmlFor="total-card-value" className="mb-2 block text-sm font-medium text-muted-foreground">Your card value</label>
          <div className="relative">
            <Input id="total-card-value" inputMode="decimal" placeholder="Enter an amount" value={amountText}
              onChange={(e) => {
                const text = e.target.value;
                if (text !== "" && !isValidAmountText(text)) return;
                setAmountText(text);
                onQuote(buildQuote(quote.brand, Number(text) || 0, quote.format, quote.currency, quote.rate));
              }}
              className="h-14 rounded-xl pr-16 font-heading text-2xl font-bold" />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{currencyName(quote)}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Amount shortcuts">
            {AMOUNT_PRESETS.map((amount) => (
              <button key={amount} type="button" aria-pressed={Number(amountText) === amount}
                onClick={() => {
                  setAmountText(String(amount));
                  onQuote(buildQuote(quote.brand, amount, quote.format, quote.currency, quote.rate));
                }}
                className={cn("h-10 rounded-xl border bg-secondary text-sm font-semibold transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary",
                  Number(amountText) === amount && "border-primary bg-primary/10 text-primary")}>
                {amount.toLocaleString()}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 shrink-0" />
          {quote.value ? "You’ll confirm the final rate before selling." : "Enter a card value to get a quote."}
        </p>
        <div className="mt-5">
          <QuoteHero quote={quote} />
        </div>
          </>
        )}
      </div>
      {quote.value > 0 && !noCurrency && (
        <div className="shrink-0 space-y-2.5 border-t bg-background px-5 pb-6 pt-3">
          <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={onAgent}><MessageCircleMore className="!size-5" />Chat with an Agent</Button>
          <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-[3.25rem] w-full rounded-2xl border-primary/40 bg-primary/10 text-[15px] text-primary hover:bg-primary/20 hover:text-primary" onClick={onSell}>
            Sell Now<ArrowRight className="!size-5" />
          </Button>
          <Button variant="outline" className="h-[3.25rem] rounded-2xl text-[15px]" onClick={()=>setPlanning(true)}>Sell later</Button>
          </div>
        </div>
      )}
      {planning && !noCurrency && <AlertsSalesSheet rate={{id: "calculator-plan", card: brandName(quote), currency: currencyName(quote), format: formatName(quote), rate: quote.rate, range: String(quote.value), change: 0, note: "From Rate Calculator"}} amount={quote.value} onClose={()=>setPlanning(false)} />}
      {sheet === "amount" && <HomeSheets sheet="amount"
        rate={{id: "calculator-amount", card: brandName(quote), currency: currencyName(quote), format: formatName(quote), rate: quote.rate, range: String(quote.value), change: 0, note: "From Rate Calculator"}}
        currency={currencyName(quote)} amount={quote.value} onClose={() => setSheet(null)} onChat={() => {}}
        onApply={(value) => {
          const amount = Number(value);
          setAmountText(String(amount));
          pick(buildQuote(quote.brand, amount, quote.format, quote.currency, quote.rate));
        }} />}

      {sheet === "brand" && (
        <BottomSheet label="Choose a gift card" onClose={() => setSheet(null)}>
          <h2 className="mb-3 font-heading text-2xl font-bold tracking-tight">Choose a gift card</h2>
          {SELL_BRANDS.map((name, j) => (
            <button key={name} type="button" onClick={() => pick(buildQuote(j, quote.value, quote.format, quote.currency))}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-medium", j === quote.brand && "bg-primary/10 text-primary")}>
              <CardArt brand={j} width={54} />{sellCardName(j)}{j === quote.brand && <Check className="ml-auto h-5 w-5" />}
            </button>
          ))}
        </BottomSheet>
      )}
      {sheet === "currency" && !noCurrency && (
        <BottomSheet label="Choose a currency" onClose={() => setSheet(null)}>
          <h2 className="mb-3 font-heading text-2xl font-bold tracking-tight">Choose a currency</h2>
          {SELL_CURRENCIES.map((name, j) => sellCurrencies(quote.brand).includes(name) && (
            <button key={name} type="button" onClick={() => pick(buildQuote(quote.brand, quote.value, quote.format, j))}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left font-medium", j === quote.currency && "bg-primary/10 text-primary")}>
              {name}{j === quote.currency && <Check className="ml-auto h-5 w-5" />}
            </button>
          ))}
        </BottomSheet>
      )}
    </>
  );
}
