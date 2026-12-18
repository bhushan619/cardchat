import { useState } from "react";
import { ArrowRight, Check, ChevronDown, CodeXml, CreditCard, Globe, Info, MessageCircleMore, PencilLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  buildQuote, brandName, currencyName, formatPoints, isValidAmountText,
  sellCardName, SELL_BRANDS, SELL_CURRENCIES, SELL_FORMATS, type SellQuote,
} from "@/lib/sellFlow";
import { cardValues, rateCurrencies, rateFormats } from "@/lib/customerRateCatalog";
import { BottomSheet, CardArt, QuoteHero, SheetHead, TopBar } from "./SellParts";

type Props = {
  quote: SellQuote;
  onQuote: (quote: SellQuote) => void;
  onBack: () => void;
  onOrders: () => void;
  onAgent: () => void;
  onSell: () => void;
  busy: boolean;
  simulateChange: boolean;
  onSimulateChange: (on: boolean) => void;
};

export default function SellCalculator({ quote, onQuote, onBack, onOrders, onAgent, onSell, busy, simulateChange, onSimulateChange }: Props) {
  const [sheet, setSheet] = useState<"brand" | "currency" | "amount" | null>(null);
  const [amountText, setAmountText] = useState("");
  const custom = buildQuote(quote.brand, Number(amountText) || 0, quote.format, quote.currency, quote.rate);
  const field = "flex h-[3.25rem] w-full items-center gap-2.5 rounded-xl border bg-secondary px-3 font-bold";

  const pick = (next: SellQuote) => { onQuote(next); setSheet(null); };

  return (
    <>
      <TopBar title="Rate Calculator" onBack={onBack} onOrders={onOrders} marked={busy} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="mt-5 grid grid-cols-[1.08fr_1fr] gap-3">
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Gift card</p>
            <button type="button" aria-label="Gift card" onClick={() => setSheet("brand")} className={field}>
              <CardArt brand={quote.brand} width={39} />{brandName(quote)}<ChevronDown className="ml-auto h-4 w-4" />
            </button>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Currency</p>
            <button type="button" aria-label="Currency" onClick={() => setSheet("currency")} className={field}>
              <Globe className="h-5 w-5" />{currencyName(quote)}<ChevronDown className="ml-auto h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-muted-foreground">Card format</p>
          <div role="radiogroup" aria-label="Card format" className="grid h-12 grid-cols-2 rounded-xl bg-secondary">
            {SELL_FORMATS.map((name, j) => {
              if (!rateFormats(brandName(quote), currencyName(quote)).includes(name)) return null;
              const Icon = j ? CodeXml : CreditCard;
              const active = j === quote.format;
              return (
                <button key={name} type="button" role="radio" aria-checked={active}
                  onClick={() => onQuote(buildQuote(quote.brand, quote.value, j, quote.currency))}
                  className={cn("flex items-center justify-center gap-2 rounded-xl text-[15px]", active && "bg-primary/15 font-bold text-primary ring-1 ring-inset ring-primary")}>
                  <Icon className="h-5 w-5" />{name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total card value</p>
            <button type="button" onClick={() => { setAmountText(""); setSheet("amount"); }} className="flex items-center gap-1.5 text-sm font-medium text-primary">
              <PencilLine className="h-3.5 w-3.5" />Custom amount
            </button>
          </div>
          <button type="button" aria-label="Total card value" onClick={() => { setAmountText(""); setSheet("amount"); }}
            className="flex h-14 w-full items-center justify-between rounded-xl border px-4">
            {quote.value ? <b className="font-heading text-2xl">{formatPoints(quote.value)}</b> : <span className="text-muted-foreground">Enter an amount</span>}
            <span className="text-sm text-muted-foreground">{currencyName(quote)}</span>
          </button>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {cardValues(brandName(quote), currencyName(quote), SELL_FORMATS[quote.format]).map((value) => (
              <button key={value} type="button" aria-pressed={value === quote.value}
                onClick={() => onQuote(buildQuote(quote.brand, value, quote.format, quote.currency, quote.rate))}
                className={cn("h-10 rounded-xl bg-secondary text-[15px] font-medium", value === quote.value && "bg-primary/15 font-bold text-primary ring-1 ring-inset ring-primary")}>
                {value}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 shrink-0" />
          {quote.value ? "You’ll confirm the final rate before selling." : "Choose a value or enter your own to get a quote."}
        </p>
        <label className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-dashed px-3 py-2.5 text-xs text-muted-foreground">
          <span>Prototype: make the rate change on the next self-service sale</span>
          <Switch checked={simulateChange} onCheckedChange={onSimulateChange} aria-label="Simulate a rate change" />
        </label>
        <div className="mt-5">
          <QuoteHero quote={quote} />
        </div>
      </div>
      {quote.value > 0 && (
        <div className="shrink-0 space-y-2.5 border-t bg-background px-5 pb-6 pt-3">
          <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={onAgent}><MessageCircleMore className="!size-5" />Chat with an Agent</Button>
          <Button variant="outline" className="h-[3.25rem] w-full rounded-2xl border-primary/40 bg-primary/10 text-[15px] text-primary hover:bg-primary/20 hover:text-primary" onClick={onSell}>
            Sell Now<ArrowRight className="!size-5" />
          </Button>
        </div>
      )}

      {sheet === "brand" && (
        <BottomSheet label="Choose a gift card" onClose={() => setSheet(null)}>
          <h2 className="mb-3 font-heading text-2xl font-bold tracking-tight">Choose a gift card</h2>
          {SELL_BRANDS.map((name, j) => (
            <button key={name} type="button" onClick={() => pick(buildQuote(j, quote.value, quote.format, quote.currency))}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-medium", j === quote.brand && "bg-primary/10 text-primary")}>
              <CardArt brand={j} width={57} />{sellCardName(j)}{j === quote.brand && <Check className="ml-auto h-5 w-5" />}
            </button>
          ))}
        </BottomSheet>
      )}
      {sheet === "currency" && (
        <BottomSheet label="Choose a currency" onClose={() => setSheet(null)}>
          <h2 className="mb-3 font-heading text-2xl font-bold tracking-tight">Choose a currency</h2>
          {SELL_CURRENCIES.map((name, j) => rateCurrencies(brandName(quote)).includes(name) && (
            <button key={name} type="button" onClick={() => pick(buildQuote(quote.brand, quote.value, quote.format, j))}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left font-medium", j === quote.currency && "bg-primary/10 text-primary")}>
              {name}{j === quote.currency && <Check className="ml-auto h-5 w-5" />}
            </button>
          ))}
        </BottomSheet>
      )}
      {sheet === "amount" && (
        <BottomSheet label="Custom value" onClose={() => setSheet(null)}>
          <SheetHead title="Custom value" onClose={() => setSheet(null)} />
          <div className="my-4"><QuoteHero quote={custom} kind="compact" /></div>
          <form onSubmit={(e) => { e.preventDefault(); if (custom.value > 0) pick(custom); }}>
            <div className="relative">
              <Input autoFocus inputMode="decimal" aria-label="Custom card value" placeholder="0" value={amountText}
                onChange={(e) => { const t = e.target.value; if (t === "" || isValidAmountText(t)) setAmountText(t); }}
                className="h-14 rounded-xl pr-16 font-heading text-2xl font-bold" />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{currencyName(quote)}</span>
            </div>
            <Button type="submit" disabled={!(custom.value > 0)} className="mt-4 h-[3.25rem] w-full rounded-2xl text-base">Use this value</Button>
          </form>
        </BottomSheet>
      )}
    </>
  );
}
