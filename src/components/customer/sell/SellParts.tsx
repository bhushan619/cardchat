import type { CSSProperties, ReactNode } from "react";
import { ChevronLeft, ReceiptText, X } from "lucide-react";
import cardArt from "@/assets/sell-card-art.webp.asset.json";
import samplePhotos from "@/assets/sell-sample-photos.webp.asset.json";
import { cn } from "@/lib/utils";
import {
  brandName, currencyName, faceLabel, formatName, formatPoints, type SellPhoto, type SellQuote,
} from "@/lib/sellFlow";

export const POINT_GLYPH =
  "M94.2562 23.8573 A48 48 0 0 0 6 50 A48 48 0 0 0 15.4648 78.6188 L7.5 96.5 L25.3812 88.5352 A48 48 0 0 0 94.2562 76.1427 L84.6953 69.9338 A36.6 36.6 0 1 1 84.6953 30.0662 Z M77.9021 34.4778 A28.5 28.5 0 1 0 77.9021 65.5222 L68.6767 59.5312 A17.5 17.5 0 1 1 68.6767 40.4688 Z";

/** An amount of CardChat points, with the points mark in front. */
export function Points({ value, plus, className }: { value: number | null; plus?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[0.12em] whitespace-nowrap tabular-nums align-middle", className)}>
      {plus && <span>+</span>}
      <svg viewBox="0 0 100 100" className="h-[0.84em] w-[0.84em]" fill="currentColor" role="img" aria-label="points">
        <path d={POINT_GLYPH} />
      </svg>
      {value === null ? "—" : formatPoints(value)}
    </span>
  );
}

/** Brand card artwork, cut from the shared 2×2 art sheet. */
export function CardArt({ brand, width, className }: { brand: number; width: number; className?: string }) {
  const style: CSSProperties = {
    width,
    height: width * (2 / 3),
    backgroundImage: `url(${cardArt.url})`,
    backgroundSize: "200% 200%",
    backgroundPosition: `${(brand % 2) * 100}% ${Math.floor(brand / 2) * 100}%`,
  };
  return <span aria-hidden className={cn("block shrink-0 bg-no-repeat", className)} style={style} />;
}

/** A card photo: a sample from the 4×4 photo sheet, or a photo picked from the device. */
export function PhotoStill({ photo, className }: { photo: SellPhoto; className?: string }) {
  if (typeof photo === "string") {
    return <img src={photo} alt="Selected card" className={cn("block h-full w-full object-cover", className)} />;
  }
  const style: CSSProperties = {
    backgroundImage: `url(${samplePhotos.url})`,
    backgroundSize: "400% 400%",
    backgroundPosition: `${((photo % 4) / 3) * 100}% ${(Math.floor(photo / 4) / 3) * 100}%`,
  };
  return <span role="img" aria-label={`Sample card photo ${photo + 1}`} className={cn("block h-full w-full bg-no-repeat", className)} style={style} />;
}

type HeroKind = "estimate" | "summary" | "compact" | "chat";

export function QuoteHero({ quote, kind = "estimate" }: { quote: SellQuote; kind?: HeroKind }) {
  const length = formatPoints(quote.total).length;
  const big = kind === "estimate" ? "text-4xl" : "text-3xl";
  const size = length > 11 ? "text-xl" : length > 8 ? "text-2xl" : big;
  return (
    <div
      className={cn(
        `sell-hero sell-hero-${quote.brand} flex flex-col justify-center px-5`,
        kind === "chat" ? "py-4" : "rounded-[1.25rem] py-5",
        kind === "estimate" && "min-h-[9.5rem]",
      )}
    >
      <CardArt
        brand={quote.brand}
        width={kind === "estimate" ? 137 : 104}
        className="absolute right-2 top-1/2 -z-10 -translate-y-1/2 -rotate-[10deg] drop-shadow-xl"
      />
      {kind === "summary" && (
        <>
          <p className="text-[15px]"><b>{brandName(quote)}</b> <span className="opacity-70">·</span> {formatName(quote)}</p>
          <p className="text-[13px] text-white/80 mt-0.5">Total card value · {faceLabel(quote)}</p>
          <div className="h-px bg-white/20 my-3" />
        </>
      )}
      <p className="text-[13px] font-medium text-white/90">
        {kind === "chat" ? "Calculator quote" : kind === "summary" ? "Estimated credit" : "You receive"}
      </p>
      <p className={cn("font-heading font-bold tracking-tight mt-1", size)}>
        <Points value={quote.value ? quote.total : null} />
      </p>
      {(kind === "estimate" || kind === "compact") && (
        <p className="flex items-center gap-1.5 text-[13px] text-white/95 mt-1.5">
          <span className="h-[7px] w-[7px] rounded-full" style={{ background: "var(--sell-shine)" }} />
          1 {currencyName(quote)} = <Points value={quote.rate} />
        </p>
      )}
    </div>
  );
}

export function TopBar({ title, onBack, onOrders, marked, close }: {
  title: string; onBack: () => void; onOrders?: () => void; marked?: boolean; close?: boolean;
}) {
  const Back = close ? X : ChevronLeft;
  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between px-3">
      <button type="button" aria-label={close ? "Close" : "Back"} onClick={onBack} className="rounded-full p-2 hover:bg-secondary">
        <Back className="h-[22px] w-[22px]" />
      </button>
      <h1 className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-heading text-lg font-bold">{title}</h1>
      {onOrders ? (
        <button type="button" aria-label="My orders" onClick={onOrders} className="relative rounded-full p-2 hover:bg-secondary">
          <ReceiptText className="h-[22px] w-[22px]" />
          {marked && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-warning" />}
        </button>
      ) : <span className="w-10" />}
    </header>
  );
}

/** Bottom sheet that stays inside the phone-width page. */
export function BottomSheet({ label, onClose, children }: { label: string; onClose?: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={label} className="relative max-h-[92%] overflow-y-auto rounded-t-3xl border-t bg-background px-5 pb-8 pt-6">
        <span className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded bg-border" />
        {children}
      </div>
    </div>
  );
}

export function SheetHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-heading text-2xl font-bold tracking-tight">{title}</h2>
      <button type="button" aria-label="Close" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[2.4rem] items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <b className="text-right">{children}</b>
    </div>
  );
}

export function StatusTag({ done }: { done: boolean }) {
  return (
    <span className={cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
      done ? "bg-success/15 text-success" : "bg-warning/15 text-warning",
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full", done ? "bg-success" : "bg-warning")} />
      {done ? "Completed" : "Processing"}
    </span>
  );
}

export function LineItem({ quote, tag }: { quote: SellQuote; tag?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <CardArt brand={quote.brand} width={52} />
        <div className="min-w-0">
          <b className="block">{brandName(quote)}</b>
          <span className="text-[13px] text-muted-foreground">{formatName(quote)} · {faceLabel(quote)}</span>
        </div>
      </div>
      {tag}
    </div>
  );
}
