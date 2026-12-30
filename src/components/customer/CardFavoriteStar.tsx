import { Star } from "lucide-react";
import { toast } from "sonner";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { addCardFavorite, favoriteKey, removeCardFavorites, restoreCardFavorites, setCustomerFavorites, getFavoriteState, useFavoriteState } from "@/lib/cardFavorites";

export function removeFavoritesWithUndo(keys: string[]) {
  const list = getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [];
  const removed = list.filter(item => keys.includes(favoriteKey(item.card, item.currency)));
  setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, removeCardFavorites(list, keys));
  toast.success(removed.length === 1 ? `${removed[0].card} ${removed[0].currency} removed` : `${removed.length} favorites removed`, {
    action: { label: "Undo", onClick: () => {
      const current = getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [];
      const restored = restoreCardFavorites(current, removed);
      setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, restored);
      if (restored.length < current.length + removed.filter(item => !current.some(saved => favoriteKey(saved.card, saved.currency) === favoriteKey(item.card, item.currency))).length) toast.error("The 10-favorite limit prevents restoring every favorite.");
    } },
  });
}
export default function CardFavoriteStar({ card, currency, compact = false }: { card: string; currency: string; compact?: boolean }) {
  const state = useFavoriteState();
  const list = state[CURRENT_CUSTOMER_ALIAS] ?? [];
  const saved = list.some(item => item.card === card && item.currency === currency);
  return <button type="button" disabled={!currency} aria-label={`${saved ? "Remove" : "Add"} ${card}${currency ? ` ${currency}` : ""} ${saved ? "from" : "to"} favorite cards`} aria-pressed={saved} onClick={() => {
    if (saved) { removeFavoritesWithUndo([favoriteKey(card, currency)]); return; }
    const result = addCardFavorite(getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [], card, currency);
    if (result.error) toast.error(result.error); else { setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, result.list); toast.success(`${card} ${currency} added to Favorite Cards`); }
  }} className={`flex shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 ${compact ? "h-8 w-8 rounded-lg" : "h-11 w-11 rounded-xl"} ${saved ? "text-warning" : "text-muted-foreground"}`}><Star className={compact ? "h-4 w-4" : "h-5 w-5"} fill={saved ? "currentColor" : "none"} /></button>;
}
