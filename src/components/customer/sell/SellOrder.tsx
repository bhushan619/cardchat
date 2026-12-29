import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Info, KeyRound, Minus, PencilLine, Plus, RefreshCw, Trash2, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  brandName, buildQuote, canSubmitSale, currencyName, faceLabel, isPhysical, isValidAmountText, reviseQuote, type SellPhoto, type SellQuote,
} from "@/lib/sellFlow";
import { BottomSheet, PhotoStill, Points, QuoteHero, TopBar } from "./SellParts";
import { CardPhotos, PhotoLibrary } from "./SellPhotos";

/** Demo codes printed on the sample photos, so the customer can type them in. */
const SAMPLE_CODES = ["DEMO-25-A1", "DEMO-25-B2", "DEMO-25-C3", "DEMO-25-D4", "DEMO-100-E5", "", "", "DEMO-25-F6", "DEMO-25-G7", "", "DEMO-25-H8", "", "DEMO-25-J9", "DEMO-MUSIC", "DEMO-STEAM", "DEMO-SHOP"];

type Props = {
  quote: SellQuote;
  onQuote: (quote: SellQuote) => void;
  onBack: () => void;
  onOrders: () => void;
  onSubmit: (quote: SellQuote, details: { photos: SellPhoto[]; codes: string[] }) => void;
  simulateChange: boolean;
  onSimulationUsed: () => void;
};

export default function SellOrder({ quote, onQuote, onBack, onOrders, onSubmit, simulateChange, onSimulationUsed }: Props) {
  const [photos, setPhotos] = useState<SellPhoto[]>([]);
  const [codes, setCodes] = useState<string[]>([""]);
  const [visible, setVisible] = useState<boolean[]>([false]);
  const [confirmed, setConfirmed] = useState(false);
  const [codeIndex, setCodeIndex] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [library, setLibrary] = useState(false);
  const [changed, setChanged] = useState(false);
  const [amountText, setAmountText] = useState(() => quote.value ? String(quote.value) : "");

  const physical = isPhysical(quote);
  const ready = canSubmitSale({ quote, codes, photos, confirmed });
  const revised = reviseQuote(quote);
  const many = codes.length > 1;

  const setCode = (j: number, text: string) => { setCodes((prev) => prev.map((c, k) => (k === j ? text : c))); setConfirmed(false); };
  const addCode = () => {
    setCodes((prev) => [...prev, ""]); setVisible((prev) => [...prev, false]); setCodeIndex(codes.length); setConfirmed(false);
  };
  const removeCode = (j: number) => {
    if (!many) return;
    setCodes((prev) => prev.filter((_, k) => k !== j)); setVisible((prev) => prev.filter((_, k) => k !== j));
    setCodeIndex((i) => Math.min(i, codes.length - 2)); setConfirmed(false);
  };
  const removePhoto = (j: number) => {
    const left = photos.length - 1;
    setPhotos((prev) => prev.filter((_, k) => k !== j)); setConfirmed(false);
    setPreview((p) => (p === null ? null : left ? Math.min(p, left - 1) : null));
  };
  const openPhoto = (j: number) => { if (codes.length === photos.length) setCodeIndex(j); setPreview(j); };
  const submit = () => {
    if (!ready) return;
    if (simulateChange) { onSimulationUsed(); setChanged(true); } else onSubmit(quote, { photos: [...photos], codes: codes.map(c => c.trim()) });
  };

  const shown = preview !== null ? photos[preview] : undefined;
  const sample = typeof shown === "number" ? SAMPLE_CODES[shown] : "";
  const activeCode = Math.min(codeIndex, codes.length - 1);

  return (
    <>
      <TopBar title="Sell Card" onBack={onBack} onOrders={onOrders} />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-4">
        <QuoteHero quote={quote} kind="summary" />
        <div>
          <label htmlFor="sale-card-value" className="mb-2 block text-sm font-medium text-muted-foreground">Your card value</label>
          <div className="relative">
            <Input id="sale-card-value" inputMode="decimal" placeholder="Enter an amount" value={amountText}
              onChange={(e) => {
                const text = e.target.value;
                if (text !== "" && !isValidAmountText(text)) return;
                setAmountText(text);
                setConfirmed(false);
                onQuote(buildQuote(quote.brand, Number(text) || 0, quote.format, quote.currency, quote.rate));
              }}
              className="h-14 rounded-xl pr-16 font-heading text-2xl font-bold" />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{currencyName(quote)}</span>
          </div>
        </div>
        {physical && <CardPhotos photos={photos} onEdit={() => setLibrary(true)} onRemove={removePhoto} onOpen={openPhoto} />}
        <section aria-label="Gift card codes">
          <div className="mb-2.5 flex items-center justify-between">
            <b>Gift card code{many ? "s" : ""}</b>
            <button type="button" onClick={addCode} className="flex items-center gap-1 text-sm font-medium text-primary"><Plus className="h-4 w-4" />Add code</button>
          </div>
          <div className="space-y-2">
            {codes.map((code, j) => (
              <div key={j} className={cn("flex h-[3.25rem] items-center gap-2 rounded-xl border bg-secondary px-3", code.trim() && "border-primary/40")}>
                <span className="w-6 text-center text-xs font-bold text-muted-foreground">{many ? String(j + 1).padStart(2, "0") : <KeyRound className="mx-auto h-4 w-4" />}</span>
                <input
                  type={visible[j] ? "text" : "password"} aria-label={`Gift card code ${j + 1}`} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                  placeholder={physical ? "Enter code from card" : "Enter gift card code"} value={code}
                  onChange={(e) => setCode(j, e.target.value)} onFocus={() => setCodeIndex(j)}
                  className="min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
                />
                <button type="button" aria-label={`${visible[j] ? "Hide" : "Show"} code ${j + 1}`} onClick={() => setVisible((prev) => prev.map((v, k) => (k === j ? !v : v)))} className="p-1 text-muted-foreground">
                  {visible[j] ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
                {many && (
                  <button type="button" aria-label={`Remove code ${j + 1}`} onClick={() => removeCode(j)} className="flex h-6 w-6 items-center justify-center rounded-full bg-background text-muted-foreground">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0" />Enter one code per card.{physical ? " Tap a photo to check the code." : ""}
          </p>
        </section>
      </div>
      <div className="shrink-0 space-y-3 border-t bg-background px-5 pb-6 pt-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><Wallet className="h-4 w-4" />CardChat Wallet</span>
          <span>1 {currencyName(quote)} = <Points value={quote.rate} /></span>
        </div>
        <label className="flex items-center gap-2.5 text-sm">
          <Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} aria-label="Confirm the quote" />
          <span>I confirm the quote of <b><Points value={quote.total} /></b>.</span>
        </label>
        <Button className="h-[3.25rem] w-full rounded-2xl text-base" disabled={!ready} onClick={submit}>Confirm Sale</Button>
      </div>

      {library && (
        <PhotoLibrary initial={photos} onCancel={() => setLibrary(false)}
          onAdd={(next) => { setPhotos(next); setConfirmed(false); setLibrary(false); }} />
      )}

      {preview !== null && shown !== undefined && (
        <div role="dialog" aria-modal="true" aria-label="Check the code on the photo" className="absolute inset-0 z-40 flex flex-col bg-background">
          <div className="flex h-14 shrink-0 items-center justify-between px-4">
            <button type="button" aria-label="Close photo" onClick={() => setPreview(null)} className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary"><X className="h-5 w-5" /></button>
            <b>Photo {preview + 1} of {photos.length}</b>
            <button type="button" aria-label="Delete photo" onClick={() => removePhoto(preview)} className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary"><Trash2 className="h-[18px] w-[18px]" /></button>
          </div>
          <div className="min-h-0 flex-1 px-5">
            <div className="relative mx-auto aspect-square h-full max-h-full max-w-full overflow-hidden rounded-2xl">
              <PhotoStill photo={shown} />
              {sample && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md bg-white/95 px-3 py-1 font-mono text-sm font-bold tracking-wider text-black shadow">{sample}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-between px-5 py-2.5">
            <button type="button" aria-label="Previous photo" disabled={preview === 0} onClick={() => openPhoto(preview - 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary disabled:opacity-30"><ChevronLeft className="h-[18px] w-[18px]" /></button>
            <div className="flex gap-1.5">{photos.map((_, k) => <span key={k} className={cn("h-1.5 w-1.5 rounded-full bg-border", k === preview && "w-4 bg-primary")} />)}</div>
            <button type="button" aria-label="Next photo" disabled={preview >= photos.length - 1} onClick={() => openPhoto(preview + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary disabled:opacity-30"><ChevronRight className="h-[18px] w-[18px]" /></button>
          </div>
          <div className="shrink-0 rounded-t-3xl border-t bg-card px-5 pb-6 pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <b>Gift card code</b>
              <button type="button" onClick={addCode} className="flex items-center gap-1 text-sm font-medium text-primary"><Plus className="h-4 w-4" />Add code</button>
            </div>
            <div role="tablist" aria-label="Cards" className="mb-2.5 flex gap-2 overflow-x-auto">
              {codes.map((code, k) => (
                <button key={k} type="button" role="tab" aria-selected={k === activeCode} onClick={() => setCodeIndex(k)}
                  className={cn("flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-sm", k === activeCode && "bg-primary/15 font-bold text-primary ring-1 ring-inset ring-primary")}>
                  {code.trim() && <Check className="h-3.5 w-3.5" />}Card {k + 1}
                </button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); setPreview(null); }}>
              <input
                type="text" aria-label={`Code for card ${activeCode + 1}`} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                placeholder="Enter code from card" value={codes[activeCode]} onChange={(e) => setCode(activeCode, e.target.value)}
                className="h-[3.25rem] w-full rounded-xl border bg-secondary px-3 font-medium outline-none focus:border-primary placeholder:font-normal placeholder:text-muted-foreground"
              />
              <p className="my-2.5 flex items-center gap-1.5 text-xs text-muted-foreground"><PencilLine className="h-3.5 w-3.5" />Type the code exactly as shown on the card.</p>
              <Button type="submit" className="h-12 w-full rounded-2xl text-base">Done</Button>
            </form>
          </div>
        </div>
      )}

      {changed && (
        <BottomSheet label="Your quote has changed">
          <div className="flex items-center justify-between">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/15 text-warning"><RefreshCw className="h-[22px] w-[22px]" /></span>
            <button type="button" aria-label="Close" onClick={() => { setChanged(false); onQuote(revised); setConfirmed(false); }} className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary"><X className="h-4 w-4" /></button>
          </div>
          <h2 className="mb-2 mt-4 font-heading text-2xl font-bold tracking-tight">Your quote has changed</h2>
          <p className="text-sm text-muted-foreground">The rate for your {faceLabel(quote)} {brandName(quote)} card has changed. Confirm the new quote to sell.</p>
          <div className="my-5 rounded-2xl bg-secondary p-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3.5">
              <span className="text-muted-foreground">Previous quote</span>
              <span className="text-base text-muted-foreground line-through"><Points value={quote.total} /></span>
            </div>
            <div className="flex items-center justify-between pt-3.5">
              <b>New quote</b>
              <span className="font-heading text-2xl font-bold text-primary"><Points value={revised.total} /></span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[13px] text-muted-foreground">
              <span>1 {currencyName(quote)} = <Points value={revised.rate} /></span>
              <span className="font-bold text-warning"><Points value={quote.total - revised.total} /> less</span>
            </div>
          </div>
          <Button className="h-[3.25rem] w-full rounded-2xl text-base" onClick={() => { setChanged(false); onSubmit(revised, { photos: [...photos], codes: codes.map(c => c.trim()) }); }}>Confirm &amp; Sell</Button>
          <Button variant="ghost" className="mt-2 h-11 w-full text-primary hover:bg-primary/10 hover:text-primary" onClick={() => { setChanged(false); onQuote(revised); setConfirmed(false); }}>Back to Order</Button>
        </BottomSheet>
      )}
    </>
  );
}
