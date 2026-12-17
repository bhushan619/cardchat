import { useEffect, useRef, useState } from "react";
import { ArrowUp, CheckCheck, ChevronLeft, CircleCheck, ClipboardList, Clock3, CodeXml, Headset, Images, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/dateTime";
import {
  brandName, currencyName, faceLabel, formatName, isOrderCompleted, isPhysical, photoCountValid,
  type SellOrder, type SellPhoto, type SellQuote,
} from "@/lib/sellFlow";
import { BottomSheet, InfoRow, LineItem, PhotoStill, Points, QuoteHero, SheetHead } from "./SellParts";
import { CardPhotos, PhotoLibrary, PhotoViewer } from "./SellPhotos";

type Props = {
  quote: SellQuote;
  orders: SellOrder[];
  now: number;
  onBack: () => void;
  onOrders: () => void;
  onSubmit: (quote: SellQuote) => SellOrder;
  onOpenOrder: (id: string) => void;
};

const Agent = ({ children }: { children: string }) => (
  <div className="mr-14 w-fit rounded-[18px] rounded-bl-md bg-card px-4 py-3 text-[15px] leading-relaxed shadow-sm">{children}</div>
);

export default function SellChat({ quote: initialQuote, orders, now, onBack, onOrders, onSubmit, onOpenOrder }: Props) {
  // The quote is fixed when the chat opens, so later calculator changes never alter what the agent saw.
  const [quote] = useState(initialQuote);
  const [openedAt] = useState(() => Date.now());
  const [photos, setPhotos] = useState<SellPhoto[]>([]);
  const [code, setCode] = useState("");
  const [review, setReview] = useState(false);
  const [library, setLibrary] = useState(false);
  const [sent, setSent] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [texts, setTexts] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const physical = isPhysical(quote);
  const order = orders.find((o) => o.id === orderId);
  const done = !!order && isOrderCompleted(order, now);
  const stage = !sent ? 0 : !order ? 2 : done ? 4 : 3;
  const ready = physical ? photoCountValid(photos.length) : code.trim().length > 0;

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [stage, texts.length, sent]);

  const attach = () => { if (physical && !photos.length) setLibrary(true); else setReview(true); };
  const send = () => { if (ready) { setReview(false); setSent(true); } };
  const removePhoto = (j: number) => setPhotos((prev) => prev.filter((_, k) => k !== j));

  const ask = physical
    ? "You can send 1–10 photos for one or more cards. Include the back only if needed."
    : "Send the gift card code here so I can check it for you.";
  const reply = stage === 2
    ? "Thanks! Please confirm the amount below so I can submit your order."
    : stage === 3
      ? "I’ve submitted your order. You can leave this chat while we process it."
      : "Your sale is complete. The points are now in your CardChat Wallet.";
  const PanelIcon = stage === 2 ? ClipboardList : stage === 3 ? Clock3 : CircleCheck;

  return (
    <>
      <header className="flex shrink-0 items-center gap-2.5 border-b bg-background px-3 py-2.5">
        <button type="button" aria-label="Back" onClick={onBack} className="rounded-full p-2 hover:bg-secondary"><ChevronLeft className="h-[22px] w-[22px]" /></button>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary"><Headset className="h-[22px] w-[22px]" /></span>
        <div>
          <h1 className="font-heading font-bold">CardChat Support</h1>
          <p className="flex items-center gap-1.5 text-xs text-primary"><span className="h-2 w-2 rounded-full bg-primary" />Online</p>
        </div>
        <button type="button" aria-label="My orders" onClick={onOrders} className="ml-auto rounded-full p-2 hover:bg-secondary"><ReceiptText className="h-[22px] w-[22px]" /></button>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/40 px-4 pb-4">
        <p className="pt-4 text-center text-xs text-muted-foreground">{formatDateTime(openedAt)}</p>

        <div className="ml-14 overflow-hidden rounded-[19px] rounded-br-md border bg-card shadow-sm">
          <QuoteHero quote={quote} kind="chat" />
          <div className="p-4">
            <div className="mb-1.5 border-b pb-3"><LineItem quote={quote} /></div>
            <InfoRow label="Exchange rate">1 {currencyName(quote)} = <Points value={quote.rate} /></InfoRow>
          </div>
        </div>
        <p className="flex items-center justify-end gap-1.5 text-[11.5px] text-muted-foreground">Sent automatically from Calculator <CheckCheck className="h-4 w-4 text-primary" /></p>
        <Agent>{`Hi! I have your ${brandName(quote)} quote for ${faceLabel(quote)}. ${ask}`}</Agent>

        {stage === 0 && (
          <Button variant="outline" className="ml-auto flex h-11 rounded-2xl border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary" onClick={attach}>
            {physical ? <Images /> : <CodeXml />}{physical ? "Choose Photos" : "Add Gift Card Code"}
          </Button>
        )}

        {sent && (
          <>
            <div className="ml-auto w-fit max-w-[75%] rounded-[19px] rounded-br-md border bg-card p-2 shadow-sm">
              {physical ? (
                <div className="grid grid-cols-2 gap-1">
                  {photos.slice(0, 4).map((photo, j) => (
                    <button key={`${photo}-${j}`} type="button" aria-label={`View sent photo ${j + 1}`} onClick={() => setPreview(j)} className="relative h-20 w-20 overflow-hidden rounded-xl">
                      <PhotoStill photo={photo} />
                      {photos.length > 4 && j === 3 && <span className="absolute inset-0 flex items-center justify-center bg-black/60 font-bold text-white">+{photos.length - 3}</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <b className="block px-2 py-1 tracking-widest">•••• •••• {code.trim().slice(-4)}</b>
              )}
            </div>
            <p className="flex items-center justify-end gap-1.5 text-[11.5px] text-muted-foreground">Sent to agent <CheckCheck className="h-4 w-4 text-primary" /></p>
            <Agent>{reply}</Agent>
            <div className="mr-10 space-y-2 rounded-[19px] border bg-card p-4 shadow-sm">
              <p className="flex items-center gap-2 text-primary"><PanelIcon className="h-5 w-5" /><b>{stage === 2 ? "Confirm your sale" : stage === 3 ? "Sale in progress" : "Points credited"}</b></p>
              <LineItem quote={quote} />
              {order ? <InfoRow label="Order number">{order.id}</InfoRow> : <InfoRow label="Exchange rate">1 {currencyName(quote)} = <Points value={quote.rate} /></InfoRow>}
              <div className="flex items-center justify-between border-t pt-3 text-sm">
                <span>{stage === 4 ? "Credited" : "Estimated Points"}</span>
                <b className="text-lg text-primary"><Points value={quote.total} plus={stage === 4} /></b>
              </div>
              {stage === 2 ? (
                <Button className="h-11 w-full rounded-xl" onClick={() => setOrderId(onSubmit(quote).id)}>Confirm Sale</Button>
              ) : (
                <Button variant="outline" className="h-11 w-full rounded-xl border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary" onClick={() => order && onOpenOrder(order.id)}>
                  {stage === 3 ? "View Order" : "View Receipt"}
                </Button>
              )}
            </div>
          </>
        )}

        {texts.map((text, j) => (
          <div key={j} className="ml-auto w-fit max-w-[75%] rounded-[18px] rounded-br-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground">{text}</div>
        ))}
        <div ref={end} />
      </div>

      <form
        className="flex shrink-0 items-center gap-2.5 border-t bg-background px-4 pb-6 pt-3"
        onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t) { setTexts((prev) => [...prev, t]); setDraft(""); } }}
      >
        <Input aria-label="Message" placeholder="Message" value={draft} onChange={(e) => setDraft(e.target.value)} className="h-11 flex-1 rounded-full bg-secondary px-4" />
        <button type="submit" aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><ArrowUp className="h-5 w-5" /></button>
      </form>

      {library && (
        <PhotoLibrary initial={photos} onCancel={() => setLibrary(false)} onAdd={(next) => { setPhotos(next); setLibrary(false); setReview(true); }} />
      )}
      {review && (
        <BottomSheet label={physical ? "Review photos" : "Gift card code"} onClose={() => setReview(false)}>
          <SheetHead title={physical ? "Review photos" : "Gift card code"} onClose={() => setReview(false)} />
          <p className="mb-4 mt-1 text-sm text-muted-foreground">{brandName(quote)} · {formatName(quote)} · {faceLabel(quote)}</p>
          {physical ? (
            <CardPhotos photos={photos} onEdit={() => { setReview(false); setLibrary(true); }} onRemove={removePhoto} onOpen={() => undefined} />
          ) : (
            <Input autoFocus aria-label="Gift card code" autoComplete="off" spellCheck={false} placeholder="Enter gift card code" value={code} onChange={(e) => setCode(e.target.value)} className="h-[3.25rem] rounded-xl" />
          )}
          <Button className="mt-4 h-[3.25rem] w-full rounded-2xl text-base" disabled={!ready} onClick={send}>
            {physical ? (photos.length ? `Send ${photos.length} ${photos.length === 1 ? "Photo" : "Photos"}` : "Send Photos") : "Send Code to Agent"}
          </Button>
        </BottomSheet>
      )}
      {preview !== null && photos[preview] !== undefined && (
        <PhotoViewer photos={photos} index={preview} onIndex={setPreview} onClose={() => setPreview(null)} />
      )}
    </>
  );
}
