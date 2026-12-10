import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  MoreVertical,
  Phone,
  Save,
  Send,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  getWelcomeMessageSettings,
  saveWelcomeMessageSettings,
  type WelcomeMessageSettings as WelcomeMessageSettingsValue,
} from "@/lib/welcomeMessage";
import { toast } from "sonner";

const howItWorks = [
  "Sent when a newly registered customer sends their first-ever message to any agent.",
  "Opening a chat without sending a message does not trigger it.",
  "Sent once per customer account, whichever agent they contact.",
  "Appears in that same conversation; the customer and the agent both see it in the history.",
  "No separate Card Chat conversation is created.",
];

function CustomerAppPreview({ settings }: { settings: WelcomeMessageSettingsValue }) {
  return (
    <div className="mx-auto w-full max-w-[290px]" aria-label="Customer app preview">
      <div className="overflow-hidden rounded-[2.5rem] border-[6px] border-secondary bg-background shadow-xl">
        <div className="flex h-7 items-center justify-between bg-card px-5 text-[10px] font-semibold">
          <span>3:06</span>
          <span className="h-2 w-2 rounded-full bg-foreground" />
          <span className="text-[9px] tracking-widest">● ᴡɪғɪ ▰</span>
        </div>
        <div className="flex items-center gap-3 border-b bg-card px-3 py-3">
          <ArrowLeft className="h-4 w-4" />
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-[10px] font-bold text-background">
            AG
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Your agent</p>
            <p className="text-[10px] text-primary">Online</p>
          </div>
          <Phone className="h-4 w-4 text-muted-foreground" />
          <MoreVertical className="h-4 w-4 text-muted-foreground" />
        </div>

        <div className="flex h-[390px] flex-col gap-3 overflow-y-auto bg-muted/20 p-3">
          <span className="mx-auto rounded-full bg-muted px-2.5 py-1 text-[9px] text-muted-foreground">Today</span>
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary/15 px-3 py-2 text-[11px] leading-relaxed">
            Hi, I would like to sell a gift card.
            <span className="mt-1 block text-right text-[8px] text-muted-foreground">3:06 PM ✓✓</span>
          </div>
          {settings.enabled && (
            <div className="max-w-[92%] rounded-2xl rounded-bl-sm border bg-card p-3 shadow-sm">
              <div className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold text-primary">
                <MessageCircle className="h-3 w-3" />
                <span className="truncate">{settings.senderLabel || "CardChat"} · Automated message</span>
              </div>
              <p className="whitespace-pre-line text-[11px] leading-relaxed text-foreground/90">
                {settings.message || "Your welcome message preview will appear here."}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t bg-card p-3">
          <div className="flex-1 rounded-full border bg-background px-3 py-2 text-[10px] text-muted-foreground">
            Type a message...
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Send className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mx-auto mb-2 h-1 w-24 rounded-full bg-foreground/70" />
      </div>
    </div>
  );
}

export default function WelcomeMessageSettings() {
  const [savedSettings, setSavedSettings] = useState(getWelcomeMessageSettings);
  const [settings, setSettings] = useState(savedSettings);

  const update = <K extends keyof WelcomeMessageSettingsValue>(
    key: K,
    value: WelcomeMessageSettingsValue[K],
  ) => setSettings((current) => ({ ...current, [key]: value }));

  const isDirty =
    settings.enabled !== savedSettings.enabled ||
    settings.senderLabel !== savedSettings.senderLabel ||
    settings.message !== savedSettings.message;

  const handleSave = () => {
    saveWelcomeMessageSettings(settings);
    setSavedSettings(settings);
    toast.success("Welcome message settings saved");
  };

  return (
    <Card className="overflow-hidden rounded-xl shadow-none">
      <CardHeader className="space-y-2 p-5 pb-4">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-primary" />
          <CardTitle className="font-heading text-base">Welcome message</CardTitle>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
            {settings.enabled ? "On" : "Off"}
          </span>
        </div>
        <CardDescription className="text-xs leading-relaxed">
          An automated message posted inside the customer's chat with the agent they pick, right after their first-ever message.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-0">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="space-y-5">
            <div className="space-y-2 rounded-lg border border-primary/15 bg-primary/5 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> How it works
              </p>
              {howItWorks.map((item) => (
                <div key={item} className="flex items-start gap-2 text-xs leading-relaxed text-foreground/75">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 p-4">
              <div>
                <label htmlFor="welcome-message-enabled" className="text-sm font-semibold">Send welcome message</label>
                <p className="mt-1 text-xs text-muted-foreground">Eligible: customers registered since 19-Nov-2026.</p>
              </div>
              <Switch
                id="welcome-message-enabled"
                checked={settings.enabled}
                onCheckedChange={(checked) => update("enabled", checked)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="welcome-sender-label" className="text-sm font-semibold">Sender label</label>
              <Input
                id="welcome-sender-label"
                value={settings.senderLabel}
                onChange={(event) => update("senderLabel", event.target.value)}
                disabled={!settings.enabled}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Shown above the message as “{settings.senderLabel || "CardChat"} · Automated message” for both customer and agent.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="welcome-message" className="text-sm font-semibold">Message</label>
                <span className="text-[10px] text-muted-foreground">{settings.message.length} characters</span>
              </div>
              <Textarea
                id="welcome-message"
                value={settings.message}
                onChange={(event) => update("message", event.target.value)}
                disabled={!settings.enabled}
                className="min-h-[220px] resize-y leading-relaxed disabled:bg-muted/40"
              />
            </div>
          </div>

          <aside className="space-y-2">
            <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5" /> Customer app preview
            </p>
            <CustomerAppPreview settings={settings} />
          </aside>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-[11px] leading-relaxed text-muted-foreground">
            Changes apply to future first messages only. Customers who were already welcomed are not sent it again.
          </p>
          <Button onClick={handleSave} disabled={!isDirty} className="shrink-0 gap-2">
            <Save className="h-4 w-4" /> Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
