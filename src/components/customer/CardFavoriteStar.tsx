import { Star } from "lucide-react";
import { toast } from "sonner";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { addCardFavorite, removeCardFavorites, restoreCardFavorites, setCustomerFavorites, getFavoriteState, useFavoriteState } from "@/lib/cardFavorites";

export function removeFavoritesWithUndo(cards: string[]) {
  const list = getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [];
  const removed = list.filter(item => cards.includes(item.card));
  setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, removeCardFavorites(list, cards));
  toast.success(removed.length === 1 ? `${removed[0].card} removed` : `${removed.length} favorites removed`, {
    action: { label: "Undo", onClick: () => {
      const current = getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [];
      const restored = restoreCardFavorites(current, removed);
      setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, restored);
      if (restored.length < current.length + removed.filter(item => !current.some(saved => saved.card === item.card)).length) toast.error("The 10-card limit prevents restoring every favorite.");
    } },
  });
}
export default function CardFavoriteStar({ card, compact = false }: { card: string; compact?: boolean }) {
  const state = useFavoriteState();
  const list = state[CURRENT_CUSTOMER_ALIAS] ?? [];
  const saved = list.some(item => item.card === card);
  return <button type="button" aria-label={`${saved ? "Remove" : "Add"} ${card} ${saved ? "from" : "to"} favorite cards`} aria-pressed={saved} onClick={() => {
    if (saved) { removeFavoritesWithUndo([card]); return; }
    const result = addCardFavorite(getFavoriteState()[CURRENT_CUSTOMER_ALIAS] ?? [], card);
    if (result.error) toast.error(result.error); else { setCustomerFavorites(CURRENT_CUSTOMER_ALIAS, result.list); toast.success(`${card} added to Favorite Cards`); }
  }} className={`flex shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${compact ? "h-8 w-8 rounded-lg" : "h-11 w-11 rounded-xl"} ${saved ? "text-warning" : "text-muted-foreground"}`}><Star className={compact ? "h-4 w-4" : "h-5 w-5"} fill={saved ? "currentColor" : "none"} /></button>;
}
