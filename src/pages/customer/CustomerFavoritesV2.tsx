import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Home, Info, Pencil, Plus, Star, X } from "lucide-react";
import CustomerLayout from "@/components/customer/CustomerLayout";
import { CardImage } from "@/components/customer/CardImage";
import CardFavoriteStar, { removeFavoritesWithUndo } from "@/components/customer/CardFavoriteStar";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { FAVORITES_LIMIT, favoriteKey, favoriteRateDestination, useFavoriteState } from "@/lib/cardFavorites";
import { rateCards, rateCurrencies } from "@/lib/customerRateCatalog";
import { customerRewardReturnTo } from "@/lib/customerNavigation";

function AddFavoriteRow({ card }: { card: string }) {
  const currencies = rateCurrencies(card);
  const [currency, setCurrency] = useState(currencies[0] ?? "");
  return <div className="flex items-center gap-2 border-b py-2">
    <CardImage card={card} size={36} />
    <span className="min-w-0 flex-1 text-sm font-semibold">{card}</span>
    <Select value={currency || undefined} onValueChange={setCurrency} disabled={!currencies.length}>
      <SelectTrigger aria-label={`Currency for ${card}`} className="h-9 w-[92px] shrink-0 rounded-lg px-2 text-xs">
        <SelectValue placeholder="No currency" />
      </SelectTrigger>
      <SelectContent>{currencies.map(code => <SelectItem key={code} value={code}>{code}</SelectItem>)}</SelectContent>
    </Select>
    <CardFavoriteStar card={card} currency={currency} compact />
  </div>;
}

export default function CustomerFavoritesV2() {
  const state = useFavoriteState();
  const favorites = state[CURRENT_CUSTOMER_ALIAS] ?? [];
  const [params, setParams] = useSearchParams();
  const editing = params.get("edit") === "1";
  const adding = params.get("add") === "1";
  const [selected, setSelected] = useState<string[]>([]);
  const change = (key: string, value: boolean) => setParams(prev => { const next = new URLSearchParams(prev); if (value) next.set(key, "1"); else next.delete(key); return next; });
  const back = customerRewardReturnTo(params.get("returnTo"), "/customer/home-v2");
  return <CustomerLayout><main className="space-y-5 p-5">
    <header className="flex items-center gap-3"><Link to={back} aria-label="Back to rates" className="flex h-11 w-11 items-center justify-center rounded-full border bg-card"><ArrowLeft className="h-5 w-5" /></Link><h1 className="flex-1 font-heading text-xl font-bold">Favorite Cards</h1><Button variant="ghost" size="icon" aria-label={editing ? "Finish editing favorites" : "Edit favorites"} onClick={() => { change("edit", !editing); setSelected([]); }}>{editing ? <X className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}</Button></header>
    <div className="flex items-center gap-2 text-sm"><Link to="/customer/home-v2" className="flex items-center gap-1 text-primary"><Home className="h-4 w-4" />Home</Link><ChevronRight className="h-4 w-4 text-muted-foreground" /><span className="flex-1 text-muted-foreground">Favorite Cards</span><span className="text-muted-foreground">{favorites.length} / {FAVORITES_LIMIT} saved</span></div>
    <section className="rounded-2xl border border-accent/15 bg-accent/10 p-5"><div className="mb-4 flex gap-2">{favorites.length ? favorites.slice(0, 3).map(item => <CardImage key={favoriteKey(item.card, item.currency)} card={item.card} size={56} />) : <Star className="h-10 w-10 text-accent" />}</div><h2 className="font-heading text-xl font-bold">Your saved cards</h2><p className="mt-2 text-sm text-muted-foreground">Open a card to see its latest rates for the saved currency. Choose card type and value when you trade.</p></section>
    <div className="divide-y" aria-label="Saved favorite cards">{favorites.map(item => {
      const key = favoriteKey(item.card, item.currency);
      const destination = favoriteRateDestination(item.card, item.currency);
      return <div key={key} className="flex items-center gap-2 py-3">
        {editing && <Checkbox aria-label={`Select ${item.card} ${item.currency} for removal`} checked={selected.includes(key)} onCheckedChange={checked => setSelected(prev => checked ? [...prev, key] : prev.filter(selectedKey => selectedKey !== key))} />}
        <CardImage card={item.card} size={44} />
        {destination ? <Link to={destination} aria-label={`Open ${item.card} ${item.currency} rates`} className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.card}</span><span className="text-xs text-muted-foreground">{item.currency || "No currency"}</span></Link> : <div className="flex-1"><p className="text-sm font-semibold">{item.card}</p><p className="text-xs text-muted-foreground">{item.currency ? `No rates in ${item.currency}` : "No rates right now"}</p></div>}
        {!editing && <CardFavoriteStar card={item.card} currency={item.currency} />}{destination && !editing && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
      </div>;
    })}{!favorites.length && <p className="py-5 text-center text-sm text-muted-foreground">No favorite cards yet. Add the cards you trade most.</p>}</div>
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Info className="h-4 w-4 shrink-0" />{editing ? "Select the card and currency combinations you want to remove." : "Tap a star to remove a favorite."}</p>
    {editing ? <Button variant="destructive" className="w-full" disabled={!selected.length} onClick={() => { removeFavoritesWithUndo(selected); setSelected([]); change("edit", false); }}>Remove selected ({selected.length})</Button> : <Button variant="outline" className="min-h-12 w-full rounded-xl border-accent/30 bg-accent/10 text-accent" onClick={() => change("add", true)}><Plus className="h-5 w-5" />Add Favorite</Button>}
    <p className="text-xs text-muted-foreground">Prototype · session-only favorites</p>
  </main><Dialog open={adding} onOpenChange={open => change("add", open)}><DialogContent className="v2-home-sheet flex !max-h-[85dvh] flex-col"><DialogTitle>Add Favorite</DialogTitle><DialogDescription>Save up to 10 card and currency combinations. Card type and value are not saved.</DialogDescription><div className="min-h-0 overflow-y-auto">{rateCards.map(card => <AddFavoriteRow key={card} card={card} />)}</div><Button onClick={() => change("add", false)}>Done</Button></DialogContent></Dialog></CustomerLayout>;
}
