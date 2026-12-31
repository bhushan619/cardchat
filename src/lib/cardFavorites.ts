import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";
import { useEffect, useState } from "react";
import { conversations } from "@/data/mock";
import { rateCards, rateCurrencies, customerRates, findCustomerRate } from "@/lib/customerRateCatalog";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { formatDateTime } from "@/lib/dateTime";

export const FAVORITES_LIMIT = 10;
export const FAVORITES_KEY = "cardchat_card_favorites";
export type CardFavorite = { card: string; currency: string; addedAt: string };
export type FavoriteState = Record<string, CardFavorite[]>;
const listeners = new Set<() => void>();
let fallback: FavoriteState | undefined;
shareSessionKey(FAVORITES_KEY, undefined, () => listeners.forEach(listener => listener()));
let storageUnavailable = false;

/** An explicit sample conversation for the same account used by V2 Home. No financial effects. */
export const favoriteDemoConversation = {
  ...conversations[0], id: "favorite-demo", alias: CURRENT_CUSTOMER_ALIAS,
  alias2: CURRENT_CUSTOMER_ALIAS, waNickname: "", whatsappNumber: "",
  lastMessage: "Favorite Cards demo · V2 account", time: "28-Dec-2026 09:00",
  unread: 0, goodRate: 0, totalValue: "0", tags: [] as string[],
};

export const favoriteKey = (card: string, currency: string) => `${card}::${currency}`;
const sameFavorite = (item: CardFavorite, card: string, currency: string) => item.card === card && item.currency === currency;
export function addCardFavorite(list: CardFavorite[], card: string, currency: string, now = Date.now()): { list: CardFavorite[]; error?: string } {
  if (!rateCards.includes(card)) return { list, error: "This card is not available to add." };
  if (!currency || !rateCurrencies(card).includes(currency)) return { list, error: currency ? "This currency is not available for this card." : "This card has no currency available to save." };
  if (list.some(item => sameFavorite(item, card, currency))) return { list };
  if (list.length >= FAVORITES_LIMIT) return { list, error: "You can save up to 10 favorite cards. Remove one before adding another." };
  return { list: [...list, { card, currency, addedAt: new Date(now).toISOString() }] };
}
export function removeCardFavorites(list: CardFavorite[], keys: string[]) {
  return list.filter(item => !keys.includes(favoriteKey(item.card, item.currency)));
}
export function restoreCardFavorites(list: CardFavorite[], removed: CardFavorite[]) {
  return [...list, ...removed.filter(item => !list.some(saved => favoriteKey(saved.card, saved.currency) === favoriteKey(item.card, item.currency)))].slice(0, FAVORITES_LIMIT);
}
export function matchingFavorites(list: CardFavorite[], card = "all") {
  return list.filter(item => card === "all" || item.card === card);
}
export function canExportFavorites(role: string) { return role === "super_admin" || role === "team_lead"; }
export function favoriteRateDestination(card: string, currency: string): string | null {
  if (!customerRates().some(rate => rate.card === card && rate.currency === currency)) return null;
  const rate = findCustomerRate(card, currency, "Physical");
  const params = new URLSearchParams({ card, currency: rate.currency, type: rate.format, ratesCard: card });
  return `/customer/home-v2?${params}`;
}
export function favoritesCsv(role: string, customers: { alias: string; channel: string }[], state: FavoriteState, card = "all") {
  if (!canExportFavorites(role)) throw new Error("Only Super Admin and Team Lead may export favorites.");
  const rows = customers.filter(customer => customer.channel === "trtc").flatMap(customer =>
    matchingFavorites(state[customer.alias] ?? [], card).map(item => [customer.alias, item.card, item.currency, formatDateTime(item.addedAt)]));
  return [["Customer ID", "Favorite card", "Currency", "Date added"], ...rows].map(row => row.map(value => {
    const text = /^[=+@-]/.test(value) ? `'${value}` : value;
    return `"${text.replace(/"/g, '""')}"`;
  }).join(",")).join("\r\n");
}
function seed(): FavoriteState {
  const date = "2026-12-23T09:00:00.000Z";
  const saved = (...cards: string[]) => cards.map(card => ({ card, currency: rateCurrencies(card)[0] ?? "", addedAt: date }));
  return {
    [CURRENT_CUSTOMER_ALIAS]: saved("iTunes US", "Amazon US", "Steam US"),
    A7X3KP: saved("iTunes US", "Steam US"), R4P8TN: saved("Amazon US"), H2L6YD: saved("Steam US"),
  };
}
export function getFavoriteState(): FavoriteState {
  if (storageUnavailable && fallback) return fallback;
  try {
    const raw = sessionStorage.getItem(FAVORITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const state: FavoriteState = {};
        for (const [alias, list] of Object.entries(parsed)) {
          if (!Array.isArray(list)) continue;
          state[alias] = list.filter(item => item && typeof item.card === "string" && typeof item.addedAt === "string" && Number.isFinite(Date.parse(item.addedAt)))
            .map(item => ({ card: item.card, currency: typeof item.currency === "string" && item.currency ? item.currency : rateCurrencies(item.card)[0] ?? "", addedAt: item.addedAt }))
            .filter((item, index, all) => all.findIndex(other => favoriteKey(other.card, other.currency) === favoriteKey(item.card, item.currency)) === index).slice(0, FAVORITES_LIMIT);
        }
        fallback = state; return state;
      }
    }
  } catch { /* Session storage may be unavailable. */ }
  return fallback ??= seed();
}
export function setCustomerFavorites(alias: string, list: CardFavorite[]) {
  const state = { ...getFavoriteState(), [alias]: list.slice(0, FAVORITES_LIMIT) };
  fallback = state;
  try { sessionStorage.setItem(FAVORITES_KEY, JSON.stringify(state)); storageUnavailable = false; publishSessionKey(FAVORITES_KEY); } catch { storageUnavailable = true; }
  listeners.forEach(listener => listener());
}
export function useFavoriteState() {
  const [state, setState] = useState(getFavoriteState);
  useEffect(() => { const refresh = () => setState(getFavoriteState()); listeners.add(refresh); refresh(); return () => { listeners.delete(refresh); }; }, []);
  return state;
}
/** Browser-generated export; keep the URL alive long enough for the download to start. */
export function downloadFavorites(csv: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "card-favorites.csv";
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
