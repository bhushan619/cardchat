import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ChevronUp, ImagePlus, Info, Lock, Pin, Plus, RotateCcw, Save, Search, Star } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/dateTime";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";
import { rateCards, rateCurrencies, rateFormats } from "@/lib/customerRateCatalog";
import { RateChart } from "@/components/customer/home/HomeRateParts";
import {
  getCardRateImages, isFallback, isHexColor, saveCardRateImages, trendShadeVars, validateCardRateImage,
  type CardRateImage,
} from "@/lib/cardRateImages";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const blank = { cardType: "", image: "", active: true, trendShade: "#2f8f63", estimateShade: "#367d62" };
type Draft = typeof blank;

/** Crop to a square and shrink, so every card image has the same shape and stays small. */
function squareImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height), canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
    img.src = url;
  });
}

function ShadeField({ id, label, hint, value, onChange }: { id: string; label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`Pick ${label.toLowerCase()}`} value={isHexColor(value) ? value : "#367d62"} onChange={e => onChange(e.target.value)}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1" />
        <Input id={id} value={value} onChange={e => onChange(e.target.value)} placeholder="#367d62" className="font-mono" maxLength={7} />
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

const MOBILE_SETTINGS_KEY = "cardchat_card_rates_mobile_settings";
const emptyMobileSettings = { card: "", currency: "", format: "", graph: true };
function readMobileSettings(): typeof emptyMobileSettings {
  try {
    const saved = JSON.parse(readLocalValue(MOBILE_SETTINGS_KEY) ?? "null");
    if (saved && rateCards.includes(saved.card) && rateCurrencies(saved.card).includes(saved.currency)
      && rateFormats(saved.card, saved.currency).includes(saved.format) && typeof saved.graph === "boolean") return saved;
  } catch { /* Invalid settings start with unselected controls. */ }
  return emptyMobileSettings;
}

export default function AdminCardRateImages() {
  const { role } = useAdminRole();
  const [params, setParams] = useSearchParams();
  const applied = { name: params.get("name") ?? "", status: params.get("status") ?? "all" };
  const [nameInput, setNameInput] = useState(applied.name);
  const [statusInput, setStatusInput] = useState(applied.status);
  const [records, setRecords] = useState<CardRateImage[]>(() => getCardRateImages());
  const [editing, setEditing] = useState<CardRateImage | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [deleting, setDeleting] = useState<CardRateImage | null>(null);
  const [mobile, setMobile] = useState(readMobileSettings);
  const pageSize = [10, 20, 50].includes(Number(params.get("size"))) ? Number(params.get("size")) : 10;
  const fileRef = useRef<HTMLInputElement>(null);

  if (role !== "super_admin" && role !== "team_lead") {
    return (
      <AdminLayout>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <Lock className="h-10 w-10 text-muted-foreground" />
          <p className="font-medium">Super Admin or Team Lead access required</p>
          <p className="text-sm text-muted-foreground">Card rate images are restricted.</p>
        </div>
      </AdminLayout>
    );
  }

  const commit = (next: CardRateImage[]) => { setRecords(next); saveCardRateImages(next); };
  const rows = records.filter(r =>
    r.cardType.toLowerCase().includes(applied.name.trim().toLowerCase())
    && (applied.status === "all" || (applied.status === "active") === r.active));

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const requestedPage = Number(params.get("page"));
  const page = Math.min(pageCount, Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1));
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const changePage = (value: number) => setParams(prev => { const next = new URLSearchParams(prev); next.set("page", String(value)); return next; });

  const search = () => setParams(prev => {
    const next = new URLSearchParams(prev);
    next.delete("page");
    nameInput.trim() ? next.set("name", nameInput.trim()) : next.delete("name");
    statusInput === "all" ? next.delete("status") : next.set("status", statusInput);
    return next;
  });
  const reset = () => { setNameInput(""); setStatusInput("all"); setParams(prev => { const next = new URLSearchParams(prev); next.delete("name"); next.delete("status"); next.delete("page"); return next; }); };

  const open = (record: CardRateImage | "new") => {
    setEditing(record);
    setDraft(record === "new" ? blank : { cardType: record.cardType, image: record.image, active: record.active, trendShade: record.trendShade, estimateShade: record.estimateShade });
  };
  const set = (patch: Partial<Draft>) => setDraft(d => ({ ...d, ...patch }));
  const editingFallback = editing !== "new" && editing !== null && isFallback(editing);

  const pickFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file.");
    if (file.size > MAX_FILE_BYTES) return toast.error("The image must be 2 MB or smaller.");
    try { set({ image: await squareImage(file) }); } catch { toast.error("That image could not be read."); }
  };

  const save = () => {
    const id = editing === "new" || !editing ? null : editing.id;
    const error = validateCardRateImage(draft, records, id);
    if (error) return toast.error(error);
    const record: CardRateImage = {
      id: id ?? `card-image-${Date.now()}`,
      cardType: draft.cardType.trim(), image: draft.image, active: editingFallback ? true : draft.active,
      trendShade: draft.trendShade.trim().toLowerCase(), estimateShade: draft.estimateShade.trim().toLowerCase(),
      updatedAt: new Date().toISOString(), updatedBy: role === "super_admin" ? "Super Admin" : "Team Lead",
    };
    commit(id ? records.map(r => r.id === id ? record : r) : [record, ...records]);
    setEditing(null);
    toast.success(id ? "Card image updated" : "Card image added");
  };

  return (
    <AdminLayout>
      <div className="space-y-3 p-4 sm:p-5">
        <div>
          <h1 className="font-heading text-lg font-bold">Card Rates Images</h1>
          <p className="text-xs text-muted-foreground">
            Images shown on the app's card rates list. The <code className="font-mono">default</code> image is used when no card type has its own image.
          </p>
        </div>

        <section aria-labelledby="mobile-settings-heading" className="rounded-xl border border-border bg-card p-3">
          <h2 id="mobile-settings-heading" className="text-sm font-semibold">Card Rates Mobile Settings</h2>
          <p className="mb-3 text-xs text-muted-foreground">What the app's Home card rates open on, and whether the rates graph is shown.</p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-full space-y-1 sm:w-52">
              <Label htmlFor="mobile-gift-card" className="text-xs text-muted-foreground">Gift card</Label>
              <Select value={mobile.card} onValueChange={card => setMobile(m => ({ ...m, card, currency: "", format: "" }))}>
                <SelectTrigger id="mobile-gift-card" className="h-8 text-xs"><SelectValue placeholder="Select gift card" /></SelectTrigger>
                <SelectContent>{rateCards.map(card => <SelectItem key={card} value={card}>{card}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="w-32 space-y-1">
              <Label htmlFor="mobile-currency" className="text-xs text-muted-foreground">Currency</Label>
              <Select value={mobile.currency} disabled={!mobile.card} onValueChange={currency => setMobile(m => ({ ...m, currency, format: "" }))}>
                <SelectTrigger id="mobile-currency" className="h-8 text-xs"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{rateCurrencies(mobile.card).map(currency => <SelectItem key={currency} value={currency}>{currency}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="w-32 space-y-1">
              <Label htmlFor="mobile-card-type" className="text-xs text-muted-foreground">Card type</Label>
              <Select value={mobile.format} disabled={!mobile.currency} onValueChange={format => setMobile(m => ({ ...m, format }))}>
                <SelectTrigger id="mobile-card-type" className="h-8 text-xs"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{rateFormats(mobile.card, mobile.currency).map(format => <SelectItem key={format} value={format}>{format}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mobile-rates-graph" className="text-xs text-muted-foreground">Card Rates graph</Label>
              <div className="flex h-8 items-center gap-2 pr-2"><Switch id="mobile-rates-graph" checked={mobile.graph} onCheckedChange={graph => setMobile(m => ({ ...m, graph }))} /><span className="text-xs text-muted-foreground">{mobile.graph ? "On" : "Off"}</span></div>
            </div>
            <Button className="h-8 gap-2 text-xs" disabled={!mobile.card || !mobile.currency || !mobile.format} onClick={() => { writeLocalValue(MOBILE_SETTINGS_KEY, JSON.stringify(mobile)); toast.success("Mobile settings saved in this browser"); }}><Save className="h-3.5 w-3.5" />Save</Button>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">Admin preview settings only; customer Home is unchanged.</p>
        </section>

        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3">
          <div className="space-y-1.5">
            <Label htmlFor="card-image-name" className="text-xs text-muted-foreground">Card Type Name</Label>
            <Input id="card-image-name" value={nameInput} onChange={e => setNameInput(e.target.value)} onKeyDown={e => e.key === "Enter" && search()} placeholder="Search card type name" className="h-8 w-52 text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-image-status" className="text-xs text-muted-foreground">Status</Label>
            <Select value={statusInput} onValueChange={setStatusInput}>
              <SelectTrigger id="card-image-status" className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={search} className="h-8 gap-2 text-xs"><Search className="h-4 w-4" /> Search</Button>
          <Button variant="outline" onClick={reset} className="h-8 gap-2 text-xs"><RotateCcw className="h-4 w-4" /> Reset</Button>
          <Button onClick={() => open("new")} className="ml-auto h-8 gap-2 text-xs"><Plus className="h-4 w-4" /> Add Card Image</Button>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
          <table aria-label="Card rate images" className="w-full min-w-[680px] text-xs">
            <thead>
              <tr className="border-b border-border text-left">
                {["Image", "Card Type Name", "Status", "Last Updated", "Actions"].map(h => <th key={h} className="bg-muted/30 px-3 py-3 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(r => (
                <tr key={r.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3"><img src={r.image} alt={`${r.cardType} card image`} className="h-10 w-10 border border-border object-cover" /></td>
                  <td className="px-4 py-3">
                    <span className="font-mono">{r.cardType}</span>
                    {isFallback(r) && <span className="ml-2 rounded-md bg-accent/10 px-1.5 py-0.5 text-xs font-medium text-accent">Fallback</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${r.active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{r.active ? "Active" : "Inactive"}</span>
                  </td>
                  <td className="px-4 py-3"><p>{formatDateTime(r.updatedAt)}</p><p className="text-xs text-muted-foreground">{r.updatedBy}</p></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-6 px-2 text-xs" aria-label={`Edit ${r.cardType}`} onClick={() => open(r)}>Edit</Button>
                      <Button variant="outline" size="sm" aria-label={`Delete ${r.cardType}`} disabled={isFallback(r)} title={isFallback(r) ? "The fallback image cannot be deleted" : undefined}
                        className="h-6 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10" onClick={() => setDeleting(r)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No card images match these filters.</td></tr>}
            </tbody>
          </table>
          </div>
          <nav aria-label="Card image pagination" className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-3 py-3">
            <span className="mr-auto text-xs text-muted-foreground">{rows.length ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, rows.length)} of ${rows.length}` : "0 images"}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Previous page" disabled={page <= 1} onClick={() => changePage(page - 1)}><ChevronLeft className="h-3.5 w-3.5" /></Button>
            <span className="rounded-md border border-accent/50 px-2.5 py-1 text-xs text-accent" aria-label={`Page ${page} of ${pageCount}`}>{page}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Next page" disabled={page >= pageCount} onClick={() => changePage(page + 1)}><ChevronRight className="h-3.5 w-3.5" /></Button>
            <Select value={String(pageSize)} onValueChange={size => setParams(prev => { const next = new URLSearchParams(prev); next.set("size", size); next.delete("page"); return next; })}>
              <SelectTrigger aria-label="Images per page" className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>{[10, 20, 50].map(size => <SelectItem key={size} value={String(size)}>{size} / page</SelectItem>)}</SelectContent>
            </Select>
          </nav>
        </div>
      </div>

      <Dialog open={editing !== null} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add Card Image" : "Edit Card Image"}</DialogTitle>
            <DialogDescription>The image and shades apply to every card whose name starts with this card type name.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="card-type-name">Card type name</Label>
              <Input id="card-type-name" value={draft.cardType} disabled={editingFallback} onChange={e => set({ cardType: e.target.value })} placeholder="e.g. iTunes" maxLength={40} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="card-image-file">Image</Label>
              <div className="flex items-center gap-3">
                {draft.image
                  ? <img src={draft.image} alt="Card image preview" className="h-16 w-16 rounded-2xl border border-border object-cover" />
                  : <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-border text-muted-foreground"><ImagePlus className="h-6 w-6" /></span>}
                <div>
                  <input ref={fileRef} id="card-image-file" type="file" accept="image/*" className="sr-only" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
                  <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>{draft.image ? "Replace image" : "Upload image"}</Button>
                  <p className="mt-1 text-xs text-muted-foreground">Square image, up to 2 MB. Other shapes are cropped to the centre.</p>
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ShadeField id="trend-shade" label="Trend section shade" hint="Home rate section, graph line and trade markers." value={draft.trendShade} onChange={v => set({ trendShade: v })} />
              <ShadeField id="estimate-shade" label="Estimate section shade" hint="Rate Calculator Estimated Points section." value={draft.estimateShade} onChange={v => set({ estimateShade: v })} />
            </div>
            <div className="mx-auto w-full max-w-[320px]" aria-label="Mobile shade preview">
              <div className="v2-price-card !rounded-[20px] !p-3" data-card-palette={draft.trendShade} style={{ ...trendShadeVars(draft.trendShade), background: `linear-gradient(180deg, color-mix(in srgb, ${isHexColor(draft.estimateShade) ? draft.estimateShade : "#367d62"} 5%, hsl(var(--card))), color-mix(in srgb, ${isHexColor(draft.trendShade) ? draft.trendShade : "#367d62"} 5%, hsl(var(--card))) 65%, hsl(var(--card)))` }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {draft.image && <img src={draft.image} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-border object-cover shadow-sm" />}
                    <p className="text-[10px] text-muted-foreground">Estimated points</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-muted-foreground" aria-label="Home card control preview">
                    <div className="flex items-center gap-1">
                      <span className="flex h-8 items-center gap-1 rounded-lg border bg-card px-2 text-[11px] font-semibold"><Pin className="h-3.5 w-3.5" />Pin</span>
                      <Info className="mx-1 h-4 w-4" />
                    </div>
                    <span className="flex min-h-8 items-center gap-1 text-[11px] font-medium"><Star className="mr-1 h-4 w-4" />Hide chart<ChevronUp className="h-3.5 w-3.5" /></span>
                  </div>
                </div>
                <div className="mt-1 border-t border-border/50 pt-1" aria-label="Trend section">
                  <RateChart compact preview card={draft.cardType || "Card"} period="30D" rate={701} currency="USD" />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div><Label htmlFor="card-image-active">Active</Label><p className="text-xs text-muted-foreground">{editingFallback ? "The fallback image is always active." : "Inactive card types use the default image and shades."}</p></div>
              <Switch id="card-image-active" checked={editingFallback || draft.active} disabled={editingFallback} onCheckedChange={v => set({ active: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>{editing === "new" ? "Add Card Image" : "Save changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete card image?</DialogTitle>
            <DialogDescription>"{deleting?.cardType}" cards will show the default image and shades in the customer app.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { commit(records.filter(r => r.id !== deleting!.id)); setDeleting(null); toast.success("Card image deleted"); }}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
