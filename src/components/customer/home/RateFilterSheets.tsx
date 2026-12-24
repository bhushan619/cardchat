import { useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Check, List, Pencil, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { RateSort } from "@/lib/customerRateCatalog";

const sorts = [
  { value: "default", label: "Default order", icon: List, note: "Offers in their default order." },
  { value: "high", label: "High to low", icon: ArrowDownWideNarrow, note: "Highest points per unit first." },
  { value: "low", label: "Low to high", icon: ArrowUpNarrowWide, note: "Lowest points per unit first." },
] as const;
const values = [25, 50, 100, 200, 300, 400, 500, 1000];

export default function RateFilterSheets({ sheet, sort, faceValue, currency = "", currencies = [], directionsOnly = false, onClose, onApply }: {
  sheet: "sort" | "face" | "currency"; sort: RateSort; faceValue?: number; currency?: string; currencies?: string[]; directionsOnly?: boolean; onClose: () => void; onApply: (value: string) => void;
}) {
  const [draft, setDraft] = useState(sheet === "currency" ? currency : faceValue ? String(faceValue) : "");
  const [custom, setCustom] = useState(faceValue && !values.includes(faceValue) ? String(faceValue) : "");
  const valid = draft === "" || (Number.isFinite(Number(draft)) && Number(draft) > 0);
  const title = sheet === "sort" ? "Sort by price" : sheet === "currency" ? "Filter by currency" : "Filter by face value";
  return <Dialog open onOpenChange={open => !open && onClose()}>
    <DialogContent hideClose className="v2-home-sheet gap-4">
      <div className="mx-auto -mt-2 h-1.5 w-10 rounded-full bg-border" />
      <div className="flex items-start justify-between gap-3">
        <div><DialogTitle className="text-xl">{title}</DialogTitle><DialogDescription className="mt-2 text-sm">{sheet === "sort" ? "Sort by the quoted points per unit of face value." : sheet === "currency" ? "Show all gift cards offered in your selected currency." : "Show offers that accept this value in their listed currency."}</DialogDescription></div>
        <button aria-label="Close filters" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"><X className="h-4 w-4" /></button>
      </div>
      {sheet === "sort" ? <>
        <div role="radiogroup" aria-label="Sort by price" className="divide-y divide-border">
          {sorts.filter(option => !directionsOnly || option.value !== "default").map(option => <button key={option.value} role="radio" aria-checked={sort === option.value} onClick={() => onApply(option.value === "default" ? "" : option.value)} className={`flex min-h-[72px] w-full items-center gap-3 text-left text-sm font-semibold ${sort === option.value ? "text-accent" : "text-foreground"}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent"><option.icon className="h-5 w-5" /></span>{option.label}
            <span aria-hidden="true" className={`ml-auto flex h-5 w-5 items-center justify-center rounded-full border ${sort === option.value ? "border-accent bg-accent text-primary-foreground" : "border-border"}`}>{sort === option.value && <Check className="h-3.5 w-3.5" />}</span>
          </button>)}
        </div>
        <p className="mt-6 flex items-center gap-2 rounded-xl border border-accent/25 bg-accent/10 p-3 text-xs text-accent"><ArrowDownWideNarrow className="h-4 w-4" />{sorts.find(s => s.value === sort)?.note}</p>
      </> : sheet === "currency" ? <>
        <div role="radiogroup" aria-label="Currency filter" className="space-y-2">
          {["", ...currencies].map(value => <button key={value} role="radio" aria-checked={draft === value} onClick={()=>setDraft(value)} className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-4 text-sm font-semibold ${draft === value ? "border-accent bg-accent/10 text-accent" : "border-border"}`}>
            {value || "All currencies"}{draft === value && <Check className="h-4 w-4"/>}
          </button>)}
        </div>
        <button className="v2-home-primary" onClick={()=>onApply(draft)}>Apply filter</button>
      </> : <>
        <div role="radiogroup" aria-label="Face value" className="grid grid-cols-3 gap-2">
          {["", ...values.map(String)].map(value => <button key={value} role="radio" aria-checked={draft === value} onClick={() => {setDraft(value); setCustom("");}} className={`min-h-10 rounded-xl border px-2 text-sm font-semibold ${draft === value ? "border-accent bg-accent/10 text-accent" : "border-border bg-muted/50"}`}>{value ? Number(value).toLocaleString("en-US") : "Any value"}</button>)}
        </div>
        <div className="relative"><Pencil className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Custom face value" placeholder="Custom value" inputMode="decimal" value={custom} onChange={e => {setCustom(e.target.value); setDraft(e.target.value);}} className="h-12 rounded-xl pl-10" /></div>
        {!valid && <p role="alert" className="text-xs text-destructive">Enter a face value greater than zero.</p>}
        <button className="v2-home-primary" disabled={!valid} onClick={() => onApply(draft ? String(Number(draft)) : "")}>Apply filter</button>
      </>}
    </DialogContent>
  </Dialog>;
}