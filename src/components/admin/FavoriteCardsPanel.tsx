import { useState } from "react";
import { Star } from "lucide-react";
import { favoriteKey, getFavoriteState } from "@/lib/cardFavorites";
import { Badge } from "@/components/ui/badge";

/** Deliberately snapshot on opening; customer updates do not change an open conversation. */
export default function FavoriteCardsPanel({ alias }: { alias: string }) {
  const [favorites] = useState(() => (getFavoriteState()[alias] ?? []).map(item => ({ ...item })));
  return <section aria-label="Customer favorite cards" className="mt-4 rounded-xl border border-accent/25 bg-accent/10 p-3">
    <div className="mb-3 flex items-center gap-2"><Star className="h-4 w-4 text-accent" /><h4 className="flex-1 text-xs font-semibold">Favorite Cards</h4><Badge variant="secondary">{favorites.length}</Badge></div>
    <div className="flex flex-wrap gap-2">{favorites.map(item => <span key={favoriteKey(item.card, item.currency)} className="inline-flex items-center gap-1 rounded-md border border-accent/25 bg-card px-2 py-1 text-xs text-accent"><Star className="h-3 w-3" fill="currentColor" />{item.card} · {item.currency}</span>)}</div>
    {!favorites.length && <p className="text-xs text-muted-foreground">No favorite cards yet</p>}
    <p className="mt-3 text-[10px] text-muted-foreground">Reopen this conversation to see updated favorites.</p>
  </section>;
}
