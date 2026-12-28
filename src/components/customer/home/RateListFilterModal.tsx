import { ArrowDownWideNarrow, ArrowUpWideNarrow, Check, LayoutGrid, ListFilter, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CardImage } from "@/components/customer/CardImage";
import { rateCards, type RateSort } from "@/lib/customerRateCatalog";

export type RateListFilter = "card" | "price" | "currency";
const prices = [
  { value: "default", label: "Default order", note: "Offers in their default order.", icon: ListFilter },
  { value: "high", label: "High to low", note: "Highest points per unit first.", icon: ArrowDownWideNarrow },
  { value: "low", label: "Low to high", note: "Lowest points per unit first.", icon: ArrowUpWideNarrow },
] as const;
export default function RateListFilterModal({ filter, card, sort, onClose, onApply }: {
  filter: Exclude<RateListFilter, "currency">; card: string; sort: RateSort;
  onClose: () => void; onApply: (value: string) => void;
}) {
  const title = filter === "card" ? "Filter by gift card" : "Sort by price";
  const checked = (selected: boolean) => <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-accent bg-accent text-primary-foreground" : "border-muted-foreground/40"}`}>{selected && <Check className="h-3.5 w-3.5" />}</span>;
  return <Dialog open onOpenChange={open => !open && onClose()}>
    <DialogContent hideClose className="v2-home-sheet flex !max-h-[85dvh] flex-col gap-3">
      <div className="mx-auto -mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/40" />
      <div className="flex items-center justify-between gap-2"><DialogTitle className="text-xl">{title}</DialogTitle><button type="button" aria-label="Close filter" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><X className="h-4 w-4" /></button></div>
      <DialogDescription className={filter === "card" ? "sr-only" : "text-xs"}>{filter === "card" ? "Choose a gift card for Live Card Rates without changing the trends selection." : "Sort by the quoted points per unit of face value."}</DialogDescription>
      {filter === "card" && <div role="radiogroup" aria-label={title} className="min-h-0 overflow-y-auto">
        {["all", ...rateCards].map(value => <button type="button" role="radio" aria-label={value === "all" ? "All cards" : value} aria-checked={card === value} key={value} onClick={() => onApply(value)} className={`flex min-h-14 w-full items-center gap-3 border-b border-border/60 px-1 py-2 text-left last:border-0 ${card === value ? "text-accent" : "text-foreground"}`}>
          {value === "all" ? <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15"><LayoutGrid className="h-5 w-5 text-accent" /></span> : <CardImage card={value} size={36} />}
          <span className="min-w-0 flex-1 text-sm font-semibold">{value === "all" ? "All cards" : value}{value === "all" && <span className="block text-xs font-normal text-muted-foreground">Show every gift card</span>}</span>{checked(card === value)}
        </button>)}
      </div>}
      {filter === "price" && <><div role="radiogroup" aria-label={title} className="mt-2">{prices.map(option => <button type="button" role="radio" aria-label={option.label} aria-checked={sort === option.value} key={option.value} onClick={() => onApply(option.value)} className={`flex min-h-16 w-full items-center gap-3 border-b border-border/60 py-3 text-left last:border-0 ${sort === option.value ? "text-accent" : "text-foreground"}`}><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent"><option.icon className="h-5 w-5" /></span><span className="flex-1 text-sm font-semibold">{option.label}</span>{checked(sort === option.value)}</button>)}</div><p className="mt-8 flex items-center gap-2 rounded-xl border border-accent/25 bg-accent/10 p-3 text-xs text-accent"><ListFilter className="h-4 w-4" />{prices.find(option => option.value === sort)?.note}</p></>}

    </DialogContent>
  </Dialog>;
}
