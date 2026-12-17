import { useState, type ReactNode } from "react";
import { Bell, Check, CheckCircle2, ChevronRight, Copy, Globe, KeyRound, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { notificationPreference, saveNotificationPreference } from "@/lib/customerNotifications";
import bankArt from "@/assets/bank-illustration.png.asset.json";
import { AccountHeader, Group, Row, SectionLabel, accountPrimary, accountSecondary } from "./AccountParts";

const page = "flex h-[100dvh] max-w-md mx-auto flex-col border-x bg-background";
const TILE_COLOURS = ["bg-amber-500", "bg-sky-600", "bg-rose-500", "bg-violet-600", "bg-emerald-600"];

// ── Bank accounts ──
export interface BankAccountsV2Props {
  accounts: { id: number; bankName: string; accountNumber: string; holderName: string }[];
  limit: number;
  banks: string[];
  adding: boolean;
  setAdding: (open: boolean) => void;
  bankName: string;
  setBankName: (name: string) => void;
  accountNumber: string;
  setAccountNumber: (value: string) => void;
  onBack: () => void;
}

export function BankAccountsV2(p: BankAccountsV2Props) {
  const cancel = () => { p.setAdding(false); p.setBankName(""); p.setAccountNumber(""); };

  if (p.adding) {
    return (
      <div className={page}>
        <AccountHeader title="Add bank account" onBack={cancel} />
        <div className="flex-1 space-y-6 overflow-y-auto px-5 pt-2">
          <p className="text-[14px] leading-5 text-muted-foreground">Payouts can only go to an account in your own name.</p>
          <div>
            <label htmlFor="v2-bank" className="mb-1.5 block text-[14px] font-bold text-muted-foreground">Bank</label>
            <Select value={p.bankName} onValueChange={p.setBankName}>
              <SelectTrigger id="v2-bank" className="h-[52px] rounded-2xl bg-secondary px-3.5 text-[14px]">
                <SelectValue placeholder="Select bank" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {p.banks.map(bank => <SelectItem key={bank} value={bank}>{bank}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="v2-account-number" className="mb-1.5 block text-[14px] font-bold text-muted-foreground">Account number</label>
            <input
              id="v2-account-number"
              inputMode="numeric"
              maxLength={10}
              placeholder="0123456789"
              value={p.accountNumber}
              onChange={e => p.setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
              className="h-[52px] w-full rounded-2xl border bg-card px-3.5 text-[14px] outline-none focus:border-primary"
            />
            <p className="mt-1 pl-5 text-[12px] text-muted-foreground">10 digits (NUBAN)</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3.5">
            <CheckCircle2 className="h-[22px] w-[22px] shrink-0 text-primary" />
            <div>
              <p className="text-[14px] font-semibold leading-5">JOHN ADEBAYO</p>
              <p className="text-[12px] leading-4 text-primary">Name returned by bank verification</p>
            </div>
          </div>
        </div>
        <div className="shrink-0 space-y-4 px-5 pb-6 pt-4">
          <button type="button" className={accountPrimary} disabled={!p.bankName || p.accountNumber.length !== 10}>Confirm & Save</button>
          <button type="button" className={accountSecondary} onClick={cancel}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      <AccountHeader title="Bank accounts" onBack={p.onBack} />
      <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-8 pt-2">
        <div className="flex items-center gap-2 rounded-[20px] border border-primary/30 bg-primary/10 py-3 pl-5 pr-3">
          <div className="min-w-0 flex-1">
            <p className="text-[18px] font-semibold leading-[26px] text-primary">Bank withdrawals</p>
            <p className="mt-1.5 text-[14px] leading-5 text-muted-foreground">Choose a linked account when you withdraw your points.</p>
          </div>
          <img src={bankArt.url} alt="" width={100} height={96} className="h-24 w-[100px] shrink-0 object-contain" />
        </div>
        <div className="pt-3">
          <SectionLabel>Linked accounts · {p.accounts.length} of {p.limit}</SectionLabel>
        </div>
        <ul className="space-y-5">
          {p.accounts.map((a, i) => (
            <li key={a.id} className="flex items-center gap-3 rounded-[20px] border bg-card p-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[14px] font-bold text-white ${TILE_COLOURS[i % TILE_COLOURS.length]}`}>
                {a.bankName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold leading-5">{a.bankName}</p>
                <p className="truncate text-[12px] leading-4 text-muted-foreground">{a.accountNumber.replace(/\*+/, "•••• ")} · {a.holderName}</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[12px] font-medium text-primary">
                <Check className="h-3 w-3" /> Verified
              </span>
              <button type="button" aria-label={`Remove ${a.bankName}`} className="p-1 text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => p.setAdding(true)} className="flex w-full items-center gap-3 rounded-[20px] border bg-card p-4 text-left hover:bg-secondary/60">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-primary/30 bg-primary/10">
                <Plus className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-5">Add bank account</span>
                <span className="block text-[12px] leading-4 text-muted-foreground">Must be in your own name</span>
              </span>
              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}

// ── Security ──
export function SecurityV2({ pinSet, twoFactorOn, onPin, onTwoFactor, onBack, children }: {
  pinSet: boolean; twoFactorOn: boolean; onPin: () => void; onTwoFactor: () => void; onBack: () => void; children?: ReactNode;
}) {
  const score = Number(pinSet) + Number(twoFactorOn);
  const level = ["Basic protection", "Good protection", "Strong protection"][score];
  const next = !pinSet
    ? { hint: `Set a Transaction PIN to reach ${twoFactorOn ? "Strong" : "Good"}.`, label: "Set PIN", run: onPin }
    : !twoFactorOn
      ? { hint: "Turn on 2-step verification to reach Strong.", label: "Turn on 2-step", run: onTwoFactor }
      : null;
  const ring = 2 * Math.PI * 32;
  return (
    <div className={page}>
      <AccountHeader title="Security" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-8 pt-1">
        <div data-testid="security-score" className="relative flex items-center gap-4 overflow-hidden rounded-[20px] p-4 text-white" style={{ background: "linear-gradient(100deg, #1c4636, #2d6a53 55%, #4b9e7b)" }}>
          <div className="relative h-[72px] w-[72px] shrink-0">
            <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="36" cy="36" r="32" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="6" />
              <circle cx="36" cy="36" r="32" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - score / 2)} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[18px] font-semibold">{score}/2</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[18px] font-semibold leading-[26px]">{level}</p>
            <p className="text-[12px] leading-4 text-white/90">{next ? next.hint : "Your PIN and 2-step verification are both on."}</p>
            {next && (
              <button type="button" onClick={next.run} className="mt-2 h-9 rounded-full bg-white/15 px-4 text-[12px] font-bold hover:bg-white/25">{next.label}</button>
            )}
          </div>
        </div>
        <section>
          <SectionLabel>Sign-in & approvals</SectionLabel>
          <Group>
            <Row icon={KeyRound} title="Transaction PIN" subtitle="Approve trades and withdrawals" value={pinSet ? "Set" : "Not set"} onClick={onPin} />
            <Row icon={ShieldCheck} title="2-step verification" subtitle="Add an extra layer of security" value={twoFactorOn ? "On" : "Off"} onClick={onTwoFactor} />
          </Group>
        </section>
        {children}
      </div>
    </div>
  );
}

// ── App settings ──
const ALERTS = [
  { key: "Order Updates", title: "Order updates", desc: "Get notified on order status changes", defaultOn: true },
  { key: "Promotions & Campaigns", title: "Promotions & campaigns", desc: "Receive promotional offers and deals", defaultOn: false },
  { key: "Chat Messages", title: "Chat messages", desc: "Agent replies and chat updates", defaultOn: true },
  { key: "Security Alerts", title: "Security alerts", desc: "Logins and password changes", defaultOn: true },
];
const LANGUAGES = [
  { code: "en", name: "English", english: "English" },
  { code: "fr", name: "Français", english: "French" },
  { code: "ha", name: "Hausa", english: "Hausa" },
  { code: "yo", name: "Yorùbá", english: "Yoruba" },
  { code: "ig", name: "Igbo", english: "Igbo" },
];
const APP_VERSION = "v1.0.0";
const APP_BUILD = "2026.03.30";

function ThemeTile({ label, selected, dark, onSelect }: { label: string; selected: boolean; dark: boolean; onSelect: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex-1 space-y-2">
      <span className={`flex h-[76px] flex-col gap-1 rounded-[14px] border p-2 ${dark ? "bg-[#0a0b0b]" : "bg-[#f1f6f7]"} ${selected ? "border-primary ring-1 ring-primary" : dark ? "border-[#383838]" : "border-[#d4e1e3]"}`}>
        <span className={`h-2 w-10 rounded-full ${dark ? "bg-white/25" : "bg-black/15"}`} />
        <span className={`h-5 rounded-md ${dark ? "bg-white/10" : "bg-white"}`} />
        <span className="h-3 w-12 rounded-full bg-[#367d62]" />
      </span>
      <span className="flex items-center justify-center gap-1.5 text-[14px] font-bold text-muted-foreground">
        <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${selected ? "border-primary" : "border-muted-foreground/50"}`}>
          {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
        </span>
        {label}
      </span>
    </button>
  );
}

export function SettingsV2({ theme, onToggleTheme, onBack }: { theme: "light" | "dark"; onToggleTheme: () => void; onBack: () => void }) {
  const [view, setView] = useState<"main" | "notifications" | "language">("main");
  const [alerts, setAlerts] = useState(() => Object.fromEntries(ALERTS.map(a => [a.key, notificationPreference(a.key, a.defaultOn)])));
  const [language, setLanguage] = useState("en");
  const alertsOn = ALERTS.filter(a => alerts[a.key]).length;

  if (view === "notifications") {
    return (
      <div className={page}>
        <AccountHeader title="Notifications" onBack={() => setView("main")} />
        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-8 pt-1">
          <p className="text-[12px] text-muted-foreground">Choose which alerts you want to receive.</p>
          <Group>
            {ALERTS.map(a => (
              <Row key={a.key} icon={Bell} title={a.title} subtitle={a.desc} right={
                <Switch aria-label={a.key} checked={alerts[a.key]} onCheckedChange={value => { setAlerts(prev => ({ ...prev, [a.key]: value })); saveNotificationPreference(a.key, value); }} />
              } />
            ))}
          </Group>
        </div>
      </div>
    );
  }

  if (view === "language") {
    return (
      <div className={page}>
        <AccountHeader title="Language" onBack={() => setView("main")} />
        <div className="flex-1 overflow-y-auto px-5 pb-8 pt-1">
          <div role="radiogroup" aria-label="Language" className="overflow-hidden rounded-[20px] border bg-card [&>*+*]:border-t">
            {LANGUAGES.map(l => (
              <button key={l.code} type="button" role="radio" aria-checked={language === l.code} aria-label={l.name} onClick={() => setLanguage(l.code)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60">
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold leading-5">{l.name}</span>
                  <span className="block text-[11px] font-medium text-muted-foreground">{l.english}</span>
                </span>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${language === l.code ? "border-primary" : "border-muted-foreground/50"}`}>
                  {language === l.code && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      <AccountHeader title="App settings" onBack={onBack} />
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-8 pt-1">
        <section>
          <SectionLabel>Preferences</SectionLabel>
          <Group>
            <Row icon={Bell} title="Notifications" subtitle={`${alertsOn} of ${ALERTS.length} alerts on`} onClick={() => setView("notifications")} />
            <Row icon={Globe} title="Language" value={LANGUAGES.find(l => l.code === language)?.name} onClick={() => setView("language")} />
          </Group>
        </section>
        <section>
          <SectionLabel>Appearance</SectionLabel>
          <div role="radiogroup" aria-label="Appearance" className="flex gap-2.5 rounded-[20px] border bg-card p-3">
            <ThemeTile label="Light" dark={false} selected={theme === "light"} onSelect={() => { if (theme !== "light") onToggleTheme(); }} />
            <ThemeTile label="Dark" dark selected={theme === "dark"} onSelect={() => { if (theme !== "dark") onToggleTheme(); }} />
          </div>
        </section>
        <div className="flex items-center gap-3 rounded-[20px] bg-secondary px-4 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[14px] font-bold text-primary-foreground">CC</span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-5">CardChat {APP_VERSION}</p>
            <p className="text-[11px] font-medium text-muted-foreground">Build {APP_BUILD}</p>
          </div>
          <button
            type="button"
            onClick={() => { void navigator.clipboard?.writeText(`CardChat ${APP_VERSION} (build ${APP_BUILD})`); toast.success("App version copied"); }}
            className="flex h-7 items-center gap-1 rounded-full bg-card px-2.5 text-[12px] font-bold"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
        </div>
        <p className="text-center text-[11px] font-medium text-muted-foreground">Mention your app version when contacting support.</p>
      </div>
    </div>
  );
}
