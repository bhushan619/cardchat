// Card images and section shades for the customer app, managed on /admin/card-rate-images.
// Prototype: stored in the browser. One record serves every card whose name starts with its
// card type name ("iTunes" covers "iTunes US" and "iTunes UK"); "default" is the fallback.
import type { CSSProperties } from "react";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";

export interface CardRateImage {
  id: string;
  cardType: string;
  image: string;
  active: boolean;
  /** Shade of the Home trend section: surface tint, graph line and trade markers. */
  trendShade: string;
  /** Shade of the Rate Calculator's Estimated Points section. */
  estimateShade: string;
  updatedAt: string;
  updatedBy: string;
}

export const FALLBACK_CARD_TYPE = "default";
export const CARD_RATE_IMAGES_KEY = "cardchat_card_rate_images";
export const CARD_RATE_IMAGES_EVENT = "card-rate-images-updated";

const tile = (from: string, to: string, inner: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/>${inner}</svg>`)}`;
const letters = (text: string) =>
  `<text x="48" y="49" text-anchor="middle" dominant-baseline="central" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${text.length > 1 ? 34 : 48}" fill="#fff">${text}</text>`;
const stroke = (inner: string) =>
  `<g transform="translate(22 22) scale(2.17)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
const NOTE = stroke(`<circle cx="8" cy="18" r="4" fill="#fff"/><path d="M12 18V2l7 4"/>`);
const CARD = stroke(`<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>`);

const seed = (cardType: string, image: string, trendShade: string, estimateShade: string): CardRateImage => ({
  id: cardType.toLowerCase().replace(/\s+/g, "-"), cardType, image, active: true, trendShade, estimateShade,
  updatedAt: "2026-11-26T07:19:00", updatedBy: "Admin One",
});

/** Placeholder artwork until real card images are uploaded in the admin panel. */
export const DEFAULT_CARD_RATE_IMAGES: CardRateImage[] = [
  seed("iTunes", tile("#fd595e", "#656cf3", NOTE), "#8b3fd9", "#b42788"),
  seed(FALLBACK_CARD_TYPE, tile("#4b9b7c", "#2c6a53", CARD), "#2f8f63", "#367d62"),
  seed("Steam", tile("#16284a", "#1b6aa5", letters("S")), "#2f7fd6", "#133a77"),
  seed("Amazon", tile("#232f3e", "#111820", letters("a")), "#d99a1f", "#a8641a"),
  seed("Razer", tile("#15171c", "#1f3d1c", letters("R")), "#d99a1f", "#2f7d32"),
  seed("Google Play", tile("#34a853", "#1a73e8", letters("G")), "#2f8f63", "#1f7a5a"),
  seed("eBay", tile("#e53238", "#0064d2", letters("e")), "#2f8f63", "#2456b8"),
  seed("Walmart", tile("#0071ce", "#004c91", letters("W")), "#2f7fd6", "#0b5cad"),
  seed("Vanilla Visa", tile("#f2a900", "#c97a00", letters("V")), "#d99a1f", "#b5731a"),
  seed("Sephora", tile("#222222", "#555555", letters("S")), "#5b6b9a", "#33384a"),
  seed("Nordstrom", tile("#3c4a5e", "#1d2634", letters("N")), "#5b6b9a", "#2d3b55"),
];

const BUILT_IN_FALLBACK = DEFAULT_CARD_RATE_IMAGES[1];

let cache: { raw: string; list: CardRateImage[] } | null = null;

export function getCardRateImages(): CardRateImage[] {
  const raw = readLocalValue(CARD_RATE_IMAGES_KEY);
  if (!raw) return DEFAULT_CARD_RATE_IMAGES;
  if (cache?.raw === raw) return cache.list;
  try {
    const list = JSON.parse(raw);
    if (Array.isArray(list)) { cache = { raw, list }; return list; }
  } catch { /* fall through to defaults */ }
  return DEFAULT_CARD_RATE_IMAGES;
}

export function saveCardRateImages(list: CardRateImage[]) {
  writeLocalValue(CARD_RATE_IMAGES_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(CARD_RATE_IMAGES_EVENT));
}

export const isFallback = (record: Pick<CardRateImage, "cardType">) => record.cardType.trim().toLowerCase() === FALLBACK_CARD_TYPE;

/** The image and shades for a card: the longest active card type its name starts with, else the fallback. */
export function cardImageFor(card: string, list = getCardRateImages()): CardRateImage {
  const name = card.trim().toLowerCase();
  const match = list
    .filter(r => r.active && !isFallback(r) && name.startsWith(r.cardType.trim().toLowerCase()))
    .sort((a, b) => b.cardType.length - a.cardType.length)[0];
  return match ?? list.find(r => r.active && isFallback(r)) ?? BUILT_IN_FALLBACK;
}

export const isHexColor = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value.trim());

export function validateCardRateImage(
  input: Pick<CardRateImage, "cardType" | "image" | "trendShade" | "estimateShade">, list: CardRateImage[], editingId?: string | null,
): string | null {
  const name = input.cardType.trim();
  if (!name) return "Enter a card type name.";
  if (list.some(r => r.id !== editingId && r.cardType.trim().toLowerCase() === name.toLowerCase())) return "This card type already has an image.";
  if (!input.image) return "Upload an image.";
  if (!isHexColor(input.trendShade)) return "Trend section shade must be a colour like #8b3fd9.";
  if (!isHexColor(input.estimateShade)) return "Estimate section shade must be a colour like #b42788.";
  return null;
}

/** Hue 0–360, saturation and lightness 0–100. */
export function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(isHexColor(hex) ? hex.trim().slice(1) : "367d62", 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}

/** Variables for .v2-price-card: the stylesheet turns them into readable light and dark shades. */
export function trendShadeVars(hex: string): CSSProperties {
  const [h, s] = hexToHsl(hex);
  return { "--card-hue": h, "--card-sat": Math.min(1, Math.round(s / 55 * 100) / 100) } as CSSProperties;
}

/** Variables for .sell-hero; lightness is capped so the white text stays readable. */
export function estimateShadeVars(hex: string): CSSProperties {
  const [h, s, l] = hexToHsl(hex);
  const light = Math.min(42, Math.max(16, l));
  return {
    "--sell-deck": `linear-gradient(135deg, hsl(${(h + 12) % 360} ${s}% ${light}%), hsl(${(h + 332) % 360} ${s}% ${Math.max(12, light - 4)}%))`,
    "--sell-shine": `hsl(${h} ${s ? 100 : 0}% 85%)`,
    "--sell-aura": `hsl(${h} ${s ? 90 : 0}% 62% / 0.4)`,
  } as CSSProperties;
}
