import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, Info, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PHOTO_LIMIT, type SellPhoto } from "@/lib/sellFlow";
import { PhotoStill } from "./SellParts";

const SAMPLE_IDS = Array.from({ length: 16 }, (_, i) => i);
const deviceUrls = new Set<string>();

/** Frees the device photos picked during this visit. */
export function releaseDevicePhotos() {
  deviceUrls.forEach((url) => URL.revokeObjectURL(url));
  deviceUrls.clear();
}

const photoWord = (n: number) => `${n} photo${n === 1 ? "" : "s"}`;

export function CardPhotos({ photos, onEdit, onRemove, onOpen }: {
  photos: SellPhoto[]; onEdit: () => void; onRemove: (index: number) => void; onOpen: (index: number) => void;
}) {
  const n = photos.length;
  return (
    <section aria-label="Card photos">
      <div className="mb-2.5 flex items-center justify-between">
        <b>Card photos</b>
        <div className="flex items-center gap-3 text-sm">
          {n > 0 && <button type="button" onClick={onEdit} className="font-medium text-primary">Edit</button>}
          <span className="text-muted-foreground">{n} / {PHOTO_LIMIT}</span>
        </div>
      </div>
      {n === 0 ? (
        <button type="button" onClick={onEdit} className="flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed border-primary/50 bg-primary/5 py-6 text-primary">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15"><Images className="h-5 w-5" /></span>
          <b>Choose Photos</b>
          <span className="text-xs text-muted-foreground">1–{PHOTO_LIMIT} photos from your library</span>
        </button>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {photos.map((photo, j) => (
            <div key={`${photo}-${j}`} className="relative aspect-square overflow-hidden rounded-xl">
              <button type="button" aria-label={`View photo ${j + 1}`} onClick={() => onOpen(j)} className="block h-full w-full">
                <PhotoStill photo={photo} />
              </button>
              <button type="button" aria-label={`Remove photo ${j + 1}`} onClick={() => onRemove(j)} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white">
                <X className="h-3 w-3" strokeWidth={2.7} />
              </button>
            </div>
          ))}
          {n < PHOTO_LIMIT && (
            <button type="button" aria-label="Add photos" onClick={onEdit} className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-primary/50 text-primary">
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Info className="h-3.5 w-3.5" />Include the back only if needed.</p>
    </section>
  );
}

/** Full-screen photo picker: sample photos plus the device library, up to 10 in order. */
export function PhotoLibrary({ initial, onCancel, onAdd }: {
  initial: SellPhoto[]; onCancel: () => void; onAdd: (photos: SellPhoto[]) => void;
}) {
  const [selection, setSelection] = useState<SellPhoto[]>(initial);
  const [preview, setPreview] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const n = selection.length;
  const full = n >= PHOTO_LIMIT;

  const toggle = (id: number) => {
    setSelection((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : prev.length < PHOTO_LIMIT ? [...prev, id] : prev));
  };
  const removeAt = (index: number) => setSelection((prev) => prev.filter((_, j) => j !== index));
  const addFromDevice = (files: FileList | null) => {
    if (!files) return;
    const urls = Array.from(files).filter((f) => f.type.startsWith("image/")).map((f) => {
      const url = URL.createObjectURL(f);
      deviceUrls.add(url);
      return url;
    });
    setSelection((prev) => [...prev, ...urls].slice(0, PHOTO_LIMIT));
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Choose photos" className="absolute inset-0 z-40 flex flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <button type="button" onClick={onCancel} className="text-primary">Cancel</button>
        <b>Photos</b>
        <button type="button" disabled={!n} onClick={() => setPreview(0)} className="font-medium text-primary disabled:opacity-40">Preview</button>
      </div>
      <div className="flex items-center justify-between px-4 pb-2">
        <b className="font-heading text-lg">Recents</b>
        <span className="text-sm text-muted-foreground">{n} / {PHOTO_LIMIT} selected</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid grid-cols-4 gap-0.5">
          {SAMPLE_IDS.map((id) => {
            const index = selection.indexOf(id);
            const chosen = index !== -1;
            return (
              <button
                key={id}
                type="button"
                aria-label={`Sample photo ${id + 1}`}
                aria-pressed={chosen}
                disabled={!chosen && full}
                onClick={() => toggle(id)}
                className={cn("relative aspect-square", !chosen && full && "opacity-40")}
              >
                <PhotoStill photo={id} />
                <span className={cn(
                  "absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-xs font-bold",
                  chosen ? "bg-primary text-primary-foreground" : "bg-black/25",
                )}>
                  {chosen ? index + 1 : ""}
                </span>
                {chosen && <span className="absolute inset-0 ring-2 ring-inset ring-primary" />}
              </button>
            );
          })}
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" aria-label="Photos from device"
          onChange={(e) => { addFromDevice(e.target.files); e.target.value = ""; }} />
        <button type="button" disabled={full} onClick={() => fileInput.current?.click()} className="flex w-full items-center gap-2.5 px-4 py-3.5 text-sm font-medium disabled:opacity-40">
          <Images className="h-[18px] w-[18px]" />Choose from device<ChevronRight className="ml-auto h-4 w-4" />
        </button>
      </div>
      <div className="shrink-0 border-t bg-card px-4 pb-6 pt-3">
        <div className="mb-2.5 flex items-center justify-between text-sm">
          <b>{full ? `Limit reached · ${PHOTO_LIMIT} photos` : n ? `${photoWord(n)} selected` : `Select up to ${PHOTO_LIMIT} photos`}</b>
          {n > 0 && <button type="button" onClick={() => setSelection([])} className="font-medium text-primary">Clear all</button>}
        </div>
        {n > 0 ? (
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {selection.map((photo, j) => (
              <div key={`${photo}-${j}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                <button type="button" aria-label={`Preview photo ${j + 1}`} onClick={() => setPreview(j)} className="block h-full w-full"><PhotoStill photo={photo} /></button>
                <button type="button" aria-label={`Unselect photo ${j + 1}`} onClick={() => removeAt(j)} className="absolute right-0.5 top-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-black/70 text-white">
                  <X className="h-3 w-3" strokeWidth={2.7} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mb-3 flex h-14 items-center justify-center rounded-lg bg-secondary text-sm text-muted-foreground">Tap photos to select them in order.</p>
        )}
        <Button className="h-12 w-full rounded-2xl text-base" disabled={!n} onClick={() => onAdd(selection)}>
          {n ? `Add ${n} ${n === 1 ? "Photo" : "Photos"}` : "Add Photos"}
        </Button>
      </div>
      {preview !== null && selection[preview] !== undefined && (
        <PhotoViewer
          photos={selection}
          index={preview}
          onIndex={setPreview}
          onClose={() => setPreview(null)}
          onRemove={(j) => { removeAt(j); setPreview(n - 1 ? Math.min(j, n - 2) : null); }}
        />
      )}
    </div>
  );
}

/** Enlarged photo with previous / next. */
export function PhotoViewer({ photos, index, onIndex, onClose, onRemove }: {
  photos: SellPhoto[]; index: number; onIndex: (index: number) => void; onClose: () => void; onRemove?: (index: number) => void;
}) {
  const round = "flex h-9 w-9 items-center justify-center rounded-full bg-white/15 disabled:opacity-30";
  return (
    <div role="dialog" aria-modal="true" aria-label="Photo preview" className="absolute inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <button type="button" aria-label="Close preview" onClick={onClose} className={round}><X className="h-5 w-5" /></button>
        <b>{index + 1} of {photos.length}</b>
        {onRemove ? (
          <button type="button" aria-label="Delete photo" onClick={() => onRemove(index)} className={round}><Trash2 className="h-[18px] w-[18px]" /></button>
        ) : <span className="w-9" />}
      </div>
      <div className="flex min-h-0 flex-1 items-center px-3">
        <div className="aspect-square w-full overflow-hidden rounded-2xl"><PhotoStill photo={photos[index]} /></div>
      </div>
      <div className="flex shrink-0 items-center justify-between px-4 pb-8 pt-4">
        <button type="button" aria-label="Previous photo" disabled={index === 0} onClick={() => onIndex(index - 1)} className={round}><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" onClick={onClose} className="rounded-full bg-white px-6 py-2 font-bold text-black">Done</button>
        <button type="button" aria-label="Next photo" disabled={index >= photos.length - 1} onClick={() => onIndex(index + 1)} className={round}><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
}
