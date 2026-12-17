export type CardCurrency = {
  code: string;
  name: string;
  symbol: string;
};

/** Face-value currency is independent from the points received for the card. */
export const CARD_CURRENCIES: CardCurrency[] = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "CAD", name: "Canadian Dollar", symbol: "₵" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$" },
];

export function cardCurrency(code: string): CardCurrency {
  return CARD_CURRENCIES.find((currency) => currency.code === code) ?? { code, name: code, symbol: `${code} ` };
}

export const currencySymbol = (code: string) => cardCurrency(code).symbol;

/** A whole-unit rate caption, for example "per $1" or "per ₵1". */
export const perUnitLabel = (code: string) => `per ${currencySymbol(code)}1`;

/** A card face value, for example "$100" or "₵100". */
export const faceValueLabel = (code: string, amount: number | string) => `${currencySymbol(code)}${amount}`;
