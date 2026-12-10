import { useState } from "react";
import { Megaphone, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BANNER_PAGES, BannerPage, MAX_BANNER_LENGTH, getBannerConfig, saveBannerConfig } from "@/lib/maintenanceBanner";

export default function MaintenanceBannerSettings() {
  const [saved, setSaved] = useState(getBannerConfig);
  const [message, setMessage] = useState(saved.message);
  const [pages, setPages] = useState<BannerPage[]>(saved.pages);

  const dirty = message !== saved.message || [...pages].sort().join() !== [...saved.pages].sort().join();
  const toggle = (id: BannerPage, on: boolean) =>
    setPages((prev) => (on ? [...new Set([...prev, id])] : prev.filter((p) => p !== id)));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    saveBannerConfig({ message, pages });
    const next = getBannerConfig();
    setSaved(next);
    setMessage(next.message);
    toast.success("Maintenance banner saved");
  };

  return (
    <Card className="overflow-hidden rounded-xl shadow-none">
      <CardHeader className="space-y-2 p-5 pb-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-warning" />
          <CardTitle className="font-heading text-base">Maintenance banner</CardTitle>
        </div>
        <CardDescription className="text-xs leading-relaxed">
          Message shown at the top of the selected pages. Leave empty or select no pages to hide it.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="banner-message" className="text-xs">Banner message</Label>
            <Textarea id="banner-message" value={message} maxLength={MAX_BANNER_LENGTH} rows={2}
              onChange={(e) => setMessage(e.target.value)} placeholder="e.g. Scheduled maintenance tonight 22:00–23:00" />
            <p className="text-right text-[11px] text-muted-foreground">{message.length}/{MAX_BANNER_LENGTH}</p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium">Show on</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {BANNER_PAGES.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                  <Checkbox checked={pages.includes(p.id)} onCheckedChange={(v) => toggle(p.id, v === true)} aria-label={p.label} />
                  <span>
                    <span className="block text-sm font-medium">{p.label}</span>
                    <span className="block text-[11px] text-muted-foreground">{p.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={!dirty} className="gap-2"><Save className="h-4 w-4" /> Save Banner</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
