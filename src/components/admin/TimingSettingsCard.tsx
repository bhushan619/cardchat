import { useState } from "react";
import { History, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { PointMark } from "@/components/PointsAmount";
import { formatDateTime } from "@/lib/dateTime";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { ROLE_AGENT_NAME } from "@/lib/newCustomerOutreach";
import { applyRuleChange, describeRuleChanges, getTimingSettings, saveTimingSettings, timingRulesError, useOrderTiming, type TimingRules } from "@/lib/orderTiming";

type Draft = { target: string; tiers: { after: string; points: string }[]; app: string; whatsapp: string };
const toDraft = (r: TimingRules): Draft => ({
  target: String(r.targetMinutes), tiers: r.tiers.map((t) => ({ after: String(t.afterMinutes), points: String(t.points) })),
  app: String(r.appReplySeconds), whatsapp: String(r.whatsappReplySeconds),
});
const num = (text: string) => (text.trim() === "" ? NaN : Number(text));
const toRules = (d: Draft): TimingRules => ({
  targetMinutes: num(d.target), tiers: d.tiers.map((t) => ({ afterMinutes: num(t.after), points: num(t.points) })),
  appReplySeconds: num(d.app), whatsappReplySeconds: num(d.whatsapp),
});

/** Settings → Order & response times: processing target, delay compensation levels and first-reply targets. */
export default function TimingSettingsCard() {
  const { role } = useAdminRole();
  const { settings } = useOrderTiming();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings.rules));
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const rules = toRules(draft);
  const dirty = describeRuleChanges(settings.rules, rules).length > 0;

  const setTier = (i: number, key: "after" | "points", value: string) =>
    setDraft((d) => ({ ...d, tiers: d.tiers.map((t, j) => (j === i ? { ...t, [key]: value } : t)) }));

  const save = () => {
    const problem = timingRulesError(rules);
    setError(problem);
    if (problem) return;
    const next = applyRuleChange(getTimingSettings(), rules, ROLE_AGENT_NAME[role] ?? "Admin", Date.now());
    saveTimingSettings(next);
    setDraft(toDraft(next.rules));
    toast({ title: "Settings saved", description: `Rule version ${next.version} applies to orders and chats created from now on.` });
  };

  return (
    <Card role="region" aria-label="Order and response times" className="rounded-xl shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="font-heading text-base">Order &amp; response times</CardTitle>
          <CardDescription>Processing target, delay compensation and first human reply targets. Rule version {settings.version}.</CardDescription>
        </div>
        <Button variant="outline" size="sm" className="shrink-0 gap-2" onClick={() => setHistoryOpen(true)}><History className="h-4 w-4" />Change history</Button>
      </CardHeader>
      <CardContent className="space-y-6">
        <section aria-label="Order processing" className="space-y-2">
          <h3 className="text-sm font-semibold">Order processing</h3>
          <div className="max-w-xs space-y-2">
            <Label htmlFor="timing-target">Processing target (minutes)</Label>
            <Input id="timing-target" type="number" min={1} max={120} value={draft.target} onChange={(e) => setDraft((d) => ({ ...d, target: e.target.value }))} />
          </div>
          <p className="text-xs text-muted-foreground">Applies to agent-assisted and self-service orders. The clock starts when the trade order is created and stops when it succeeds, fails or is cancelled.</p>
        </section>

        <section aria-label="Delay compensation" className="space-y-2">
          <h3 className="text-sm font-semibold">Delay compensation</h3>
          <ul className="space-y-2">
            {draft.tiers.map((t, i) => (
              <li key={i} className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`tier-after-${i}`} className="text-xs">Level {i + 1}: overdue by (minutes)</Label>
                  <Input id={`tier-after-${i}`} type="number" min={1} className="w-44" value={t.after} onChange={(e) => setTier(i, "after", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`tier-points-${i}`} className="flex items-center gap-1 text-xs">Level {i + 1}: compensation <PointMark className="h-3 w-3" /></Label>
                  <Input id={`tier-points-${i}`} type="number" min={1} className="w-44" value={t.points} onChange={(e) => setTier(i, "points", e.target.value)} />
                </div>
                <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground" aria-label={`Remove level ${i + 1}`} disabled={draft.tiers.length <= 1}
                  onClick={() => setDraft((d) => ({ ...d, tiers: d.tiers.filter((_, j) => j !== i) }))}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" className="gap-2" disabled={draft.tiers.length >= 8} onClick={() => setDraft((d) => ({ ...d, tiers: [...d.tiers, { after: "", points: "" }] }))}><Plus className="h-4 w-4" />Add level</Button>
          <p className="text-xs text-muted-foreground">Only the highest level reached is paid, once, and only for successful orders. Nothing is paid below the first level.</p>
        </section>

        <section aria-label="First human reply targets" className="space-y-2">
          <h3 className="text-sm font-semibold">First human reply targets</h3>
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="timing-app">App (seconds)</Label>
              <Input id="timing-app" type="number" min={5} max={3600} value={draft.app} onChange={(e) => setDraft((d) => ({ ...d, app: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="timing-whatsapp">WhatsApp (seconds)</Label>
              <Input id="timing-whatsapp" type="number" min={5} max={3600} value={draft.whatsapp} onChange={(e) => setDraft((d) => ({ ...d, whatsapp: e.target.value }))} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Automatic greetings and system notices do not count as a reply.</p>
        </section>

        {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">Prototype: saved for this session only. Compensation is simulated and never changes a wallet.</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!dirty} onClick={() => { setDraft(toDraft(settings.rules)); setError(null); }}>Discard</Button>
            <Button disabled={!dirty} onClick={save}>Save changes</Button>
          </div>
        </div>
      </CardContent>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Change history</DialogTitle>
            <DialogDescription>Each save creates a new rule version. Orders keep the version they were created under.</DialogDescription>
          </DialogHeader>
          <ul className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
            {settings.history.map((h) => (
              <li key={h.version} className="rounded-lg border p-3 text-sm">
                <p className="font-semibold">Version {h.version} · {h.by}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(h.at)}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">{h.changes.map((c) => <li key={c}>{c}</li>)}</ul>
              </li>
            ))}
            <li className="rounded-lg border p-3 text-sm">
              <p className="font-semibold">Version 1 · Default rules</p>
              <p className="text-xs text-muted-foreground">10-minute target; 5, 10, 15 and 20 minutes overdue pay 200, 400, 600 and 1,000; App 30 seconds, WhatsApp 60 seconds.</p>
            </li>
          </ul>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
