import { cardImageFor } from "@/lib/cardRateImages";
import { cn } from "@/lib/utils";

/** The one gift card image used across the customer app, managed in the admin panel. */
export function CardImage({ card, size, className }: { card: string; size: number; className?: string }) {
  return (
    <img
      src={cardImageFor(card).image} alt="" aria-hidden="true" data-card-image={card}
      className={cn("block shrink-0 border border-border/50 object-cover", className)}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.24) }}
    />
  );
}
