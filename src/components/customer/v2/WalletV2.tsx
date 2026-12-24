import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Clock, Eye, EyeOff, KeyRound, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { PointMark, PointsAmount, formatCompactPoints, formatPoints } from "@/components/PointsAmount";
import { BottomSheet } from "@/components/customer/sell/SellParts";
import { formatDateAndTime } from "@/lib/dateTime";
import { PIN_LENGTH } from "@/lib/authV2";
import { NO_WALLET_FILTER, walletFilterActive, walletTxDay, walletTxMatches, type WalletDatePreset, type WalletFilter, type WalletTxType } from "@/lib/walletFilters";
import { MAX_WITHDRAWAL, MIN_WITHDRAWAL, withdrawalLimitsLabel, withdrawalWithinLimits } from "@/lib/withdrawalRules";
import { cn } from "@/lib/utils";
import { Chip, Keypad, PinDots, V2TopBar, v2Ghost, v2Page, v2Primary, v2RoundButton } from "./V2Kit";

export interface WalletTx { id: string; type: "credit" | "withdrawal"; amount: number; description: string; date: string; time: string }
export interface WalletAccount { id: number; bankName: string; accountNumber: string }
export interface WithdrawalRecord { id: string; amount: number; bank: string; date: string; time: string }

export interface WalletV2Props {
  balance: number;
  transactions: readonly WalletTx[];
  pending: readonly WithdrawalRecord[];
  accounts: readonly WalletAccount[];
  pinSet: boolean;
  verifyPin: (pin: string) => Promise<boolean>;
  onWithdraw: (amount: number, accountId: string) => WithdrawalRecord;
  onBack: () => void;
  onSecurity: () => void;
}

const TYPES: [WalletTxType, string][] = [["all", "All"], ["credit", "Credits"], ["withdrawal", "Withdrawals"]];
const DATES: [WalletDatePreset, string][] = [["any", "Any time"], ["today", "Today"], ["7d", "Last 7 days"], ["month", "This month"], ["custom", "Custom"]];
const QUICK = [10_000, 50_000, 150_000];

const txTitle = (tx: WalletTx) =>
  tx.type === "credit" ? tx.description.replace(/^Order\s+#\S+\s+—\s+/, "") : tx.description.replace(/\s+\*+\d+$/, "");
const txDetail = (tx: WalletTx) =>
  tx.type === "credit" ? (/#\S+/.exec(tx.description)?.[0] ?? tx.id) : (/\*+\d+$/.exec(tx.description)?.[0] ?? tx.id);
const stamp = (tx: { date: string; time: string }) => formatDateAndTime(tx.date, tx.time);
const maskAccount = (number: string) => `•••• ${number.replace(/\D/g, "").slice(-4)}`;

/** CardChat 2.0 wallet: balance, history with filters, and the withdraw flow (amount → PIN → receipt). */
export default function WalletV2(p: WalletV2Props) {
  const [view, setView] = useState<"wallet" | "withdraw" | "success">("wallet");
  const [shown, setShown] = useState(true);
  const [filter, setFilter] = useState<WalletFilter>(NO_WALLET_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detail, setDetail] = useState<WalletTx | null>(null);
  const [receipt, setReceipt] = useState<WithdrawalRecord | null>(null);

  const now = useMemo(() => new Date(), []);
  const rows = useMemo(
    () => p.transactions.filter((tx) => walletTxMatches(tx, filter, now))
      .sort((a, b) => (walletTxDay(b.date)?.getTime() ?? 0) - (walletTxDay(a.date)?.getTime() ?? 0) || stamp(b).localeCompare(stamp(a))),
    [p.transactions, filter, now],
  );
  const groups = useMemo(() => {
    const map = new Map<string, WalletTx[]>();
    for (const tx of rows) {
      const day = stamp(tx).split(" ")[0];
      map.set(day, [...(map.get(day) ?? []), tx]);
    }
    return [...map.entries()];
  }, [rows]);
  const moneyIn = p.transactions.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0);
  const moneyOut = p.transactions.filter((t) => t.type === "withdrawal").reduce((sum, t) => sum + t.amount, 0) + p.pending.reduce((sum, w) => sum + w.amount, 0);

  if (view === "withdraw") {
    return (
      <WithdrawScreen
        {...p}
        onCancel={() => setView("wallet")}
        onDone={(record) => { setReceipt(record); setView("success"); }}
      />
    );
  }

  if (view === "success" && receipt) {
    const share = async () => {
      const text = `CardChat withdrawal ${receipt.id}: ${formatPoints(receipt.amount)} points to ${receipt.bank} on ${receipt.time}`;
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); toast.success("Receipt copied"); }
      } catch { /* sharing was dismissed */ }
    };
    return (
      <div className={v2Page}>
        <main className="flex flex-1 flex-col items-center overflow-y-auto px-6 pt-16 text-center">
          <span className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-9 w-9" strokeWidth={3} /></span>
          </span>
          <h1 className="mt-5 text-[28px] font-bold leading-9">Withdrawal sent</h1>
          <p className="mt-3 text-[14px] leading-5 text-muted-foreground">
            {formatPoints(receipt.amount)} points are on their way to your {receipt.bank.replace(/\s+\S+$/, "")} account. Most transfers arrive within minutes.
          </p>
          <dl className="mt-5 w-full space-y-3 rounded-[20px] border bg-card p-4 text-left text-[13px]" aria-label="Receipt">
            <ReceiptRow label="Amount"><PointsAmount value={receipt.amount} /></ReceiptRow>
            <ReceiptRow label="To">{receipt.bank}</ReceiptRow>
            <ReceiptRow label="Reference">{receipt.id}</ReceiptRow>
            <ReceiptRow label="Date">{receipt.time}</ReceiptRow>
            <ReceiptRow label="New balance"><PointsAmount value={p.balance} /></ReceiptRow>
          </dl>
          <p className="mt-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-warning/15 px-3 text-[12px] font-bold text-warning-foreground dark:text-warning">
            <Clock className="h-3.5 w-3.5" /> Processing · you'll get a notification
          </p>
        </main>
        <div className="shrink-0 space-y-2 px-5 pb-6 pt-3">
          <button type="button" className={v2Primary} onClick={() => { setReceipt(null); setView("wallet"); }}>Back to wallet</button>
          <button type="button" className={v2Ghost} onClick={share}>Share receipt</button>
        </div>
      </div>
    );
  }

  return (
    <div className={v2Page}>
      <V2TopBar
        title="My wallet" onBack={p.onBack}
        right={
          <button type="button" aria-label="Filter transactions" onClick={() => setFilterOpen(true)} className={cn(v2RoundButton, "relative")}>
            <SlidersHorizontal className="h-5 w-5" />
            {walletFilterActive(filter) && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-primary" />}
          </button>
        }
      />
      <main className="flex-1 space-y-4 overflow-y-auto px-5 pb-8 pt-2">
        <section aria-label="Available points" className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1c4636] via-[#2d6a53] to-[#4b9e7b] p-5 text-white">
          <span aria-hidden className="pointer-events-none absolute -right-12 top-6 h-48 w-48 rounded-full bg-white/10 blur-xl" />
          <div className="relative flex items-center justify-between">
            <p className="text-[16px] text-white/85">Available points</p>
            <button type="button" aria-label={shown ? "Hide points" : "Show points"} onClick={() => setShown((v) => !v)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
              {shown ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <p className="relative mt-2 font-heading text-[40px] font-bold leading-[48px]" data-testid="wallet-balance">
            {shown ? <PointsAmount value={p.balance} /> : "••••••"}
          </p>
          <p className="relative text-[12px] text-white/75">1 Point = 1 Naira</p>
          <button type="button" onClick={() => setView("withdraw")} className="relative mt-4 flex h-12 w-full items-center justify-center rounded-full bg-white text-[16px] font-bold text-[#255a44]">
            Withdraw
          </button>
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <Summary label="Money in" value={moneyIn} tone="in" />
          <Summary label="Money out" value={moneyOut} tone="out" />
        </div>

        {p.pending.length > 0 && (
          <section aria-label="Pending withdrawals">
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Pending withdrawals</h2>
            <ul className="overflow-hidden rounded-[20px] border bg-card [&>*+*]:border-t">
              {p.pending.map((w) => (
                <li key={w.id} className="flex items-center gap-3 px-3.5 py-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning"><Clock className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">Withdrawal to {w.bank}</span>
                    <span className="block text-[12px] text-muted-foreground">{w.time} · Processing</span>
                  </span>
                  <PointsAmount value={w.amount} prefix="−" className="text-[14px] font-semibold text-destructive" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Transaction type">
          {TYPES.map(([type, label]) => (
            <Chip key={type} active={filter.type === type} onClick={() => setFilter((f) => ({ ...f, type }))}>{label}</Chip>
          ))}
        </div>

        {groups.length === 0 && <p className="py-10 text-center text-[14px] text-muted-foreground">No transactions match these filters.</p>}
        {groups.map(([day, list]) => (
          <section key={day} aria-label={day}>
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{day}</h2>
            <ul className="overflow-hidden rounded-[20px] border bg-card [&>*+*]:border-t">
              {list.map((tx) => {
                const out = tx.type === "withdrawal";
                const body = (
                  <>
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", out ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
                      {out ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{txTitle(tx)}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{txDetail(tx)} · {stamp(tx).split(" ")[1]}</span>
                    </span>
                    <PointsAmount value={tx.amount} prefix={out ? "−" : "+"} className={cn("text-[14px] font-semibold", out ? "text-destructive" : "text-primary")} />
                  </>
                );
                return (
                  <li key={tx.id}>
                    {out
                      ? <button type="button" onClick={() => setDetail(tx)} className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left hover:bg-secondary/60">{body}</button>
                      : <div className="flex items-center gap-3 px-3.5 py-3.5">{body}</div>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>

      {filterOpen && (
        <FilterSheet
          filter={filter} onClose={() => setFilterOpen(false)}
          count={(f) => p.transactions.filter((tx) => walletTxMatches(tx, f, now)).length}
          onApply={(f) => { setFilter(f); setFilterOpen(false); }}
        />
      )}
      {detail && (
        <BottomSheet label="Withdrawal details" onClose={() => setDetail(null)}>
          <SheetTitle title="Withdrawal details" onClose={() => setDetail(null)} />
          <p className="mt-4 text-center text-[32px] font-bold text-destructive"><PointsAmount value={detail.amount} prefix="−" /></p>
          <dl className="mt-4 space-y-3 rounded-[20px] border bg-card p-4 text-[13px]">
            <ReceiptRow label="Status">Completed</ReceiptRow>
            <ReceiptRow label="Destination">{detail.description.replace(/^Withdrawal to\s*/i, "")}</ReceiptRow>
            <ReceiptRow label="Date">{stamp(detail)}</ReceiptRow>
            <ReceiptRow label="Reference">{detail.id}</ReceiptRow>
            <ReceiptRow label="Fee">Free</ReceiptRow>
          </dl>
        </BottomSheet>
      )}
    </div>
  );
}

function Summary({ label, value, tone }: { label: string; value: number; tone: "in" | "out" }) {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border bg-card p-3">
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tone === "in" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>
        {tone === "in" ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-medium text-muted-foreground">{label}</span>
        <PointsAmount value={value} className="text-[14px] font-semibold" />
      </span>
    </div>
  );
}

function ReceiptRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}

function SheetTitle({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[20px] font-bold leading-7">{title}</h2>
      <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary"><X className="h-4 w-4" /></button>
    </div>
  );
}

function FilterSheet({ filter, count, onApply, onClose }: {
  filter: WalletFilter; count: (f: WalletFilter) => number; onApply: (f: WalletFilter) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(filter);
  const results = count(draft);
  const dateInput = "mt-1 h-12 w-full rounded-2xl border bg-card px-3 text-[14px] outline-none focus:border-primary";
  return (
    <BottomSheet label="Filter transactions" onClose={onClose}>
      <SheetTitle title="Filter transactions" onClose={onClose} />
      <p className="mt-5 text-[14px] font-semibold">Transaction type</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {TYPES.map(([type, label]) => <Chip key={type} active={draft.type === type} onClick={() => setDraft({ ...draft, type })}>{label}</Chip>)}
      </div>
      <p className="mt-5 text-[14px] font-semibold">Date</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Filter by date">
        {DATES.map(([preset, label]) => <Chip key={preset} active={draft.preset === preset} onClick={() => setDraft({ ...draft, preset })}>{label}</Chip>)}
      </div>
      {draft.preset === "custom" && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-[11px] font-medium text-muted-foreground">From
            <input type="date" className={dateInput} value={draft.from ?? ""} max={draft.to || undefined} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
          </label>
          <label className="text-[11px] font-medium text-muted-foreground">To
            <input type="date" className={dateInput} value={draft.to ?? ""} min={draft.from || undefined} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </label>
        </div>
      )}
      <div className="mt-6 grid grid-cols-[auto_1fr] gap-2">
        <button type="button" className={cn(v2Ghost, "w-auto")} onClick={() => setDraft(NO_WALLET_FILTER)}>Reset</button>
        <button type="button" className={v2Primary} onClick={() => onApply(draft)}>Show {results} {results === 1 ? "result" : "results"}</button>
      </div>
    </BottomSheet>
  );
}

function WithdrawScreen(p: WalletV2Props & { onCancel: () => void; onDone: (record: WithdrawalRecord) => void }) {
  const [amountText, setAmountText] = useState("");
  const [accountId, setAccountId] = useState(() => (p.accounts[0] ? String(p.accounts[0].id) : ""));
  const [picking, setPicking] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const amount = Number(amountText || 0);
  const account = p.accounts.find((a) => String(a.id) === accountId);
  const max = Math.min(p.balance, MAX_WITHDRAWAL);
  const problem = !amountText ? ""
    : !withdrawalWithinLimits(amount) ? `Amount must be between ${withdrawalLimitsLabel}.`
    : amount > p.balance ? `You have ${formatPoints(p.balance)} points available.` : "";
  const ready = !!amountText && !problem && !!account;

  const addDigit = (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + digit;
    setPin(next); setPinError(false);
    if (next.length < PIN_LENGTH) return;
    void p.verifyPin(next).then((ok) => {
      if (!ok) { setPinError(true); setPin(""); return; }
      setPinOpen(false);
      p.onDone(p.onWithdraw(amount, accountId));
    });
  };

  return (
    <div className={v2Page}>
      <V2TopBar title="Withdraw" onBack={p.onCancel} />
      <main className="flex-1 space-y-5 overflow-y-auto px-5 pb-4 pt-2">
        <div className={cn("rounded-3xl border bg-card px-5 py-5 text-center focus-within:border-primary", problem && "border-destructive")}>
          <label htmlFor="v2-withdraw-amount" className="text-[14px] font-bold text-muted-foreground">Amount to withdraw</label>
          <div className="mt-2 flex items-baseline justify-center gap-2">
            <input
              id="v2-withdraw-amount" inputMode="numeric" placeholder="0" autoComplete="off" aria-invalid={!!problem} aria-describedby="v2-withdraw-note"
              value={amountText ? formatPoints(amount) : ""}
              onChange={(e) => setAmountText(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 7))}
              className="w-44 bg-transparent text-right text-[32px] font-semibold leading-10 outline-none placeholder:text-muted-foreground/50"
            />
            <span className="text-[12px] font-bold text-muted-foreground">pts</span>
          </div>
          <p className="mx-auto mt-3 inline-flex h-6 items-center gap-1 rounded-full bg-primary/10 px-3 text-[12px] font-bold text-primary">
            Available <PointsAmount value={p.balance} />
          </p>
        </div>
        <div>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick amounts">
            {QUICK.map((q) => (
              <button
                key={q} type="button" disabled={q > max} aria-pressed={amount === q} onClick={() => setAmountText(String(q))}
                className={cn("flex h-10 items-center justify-center gap-1 rounded-full border text-[14px] font-bold disabled:opacity-40", amount === q ? "border-primary bg-primary/10 text-primary" : "bg-card")}
              >
                <PointMark className="h-3 w-3" /> {formatCompactPoints(q)}
              </button>
            ))}
            <button
              type="button" disabled={max < MIN_WITHDRAWAL} aria-pressed={amount === max} onClick={() => setAmountText(String(Math.floor(max)))}
              className={cn("h-10 rounded-full border text-[14px] font-bold disabled:opacity-40", amount === max ? "border-primary bg-primary/10 text-primary" : "bg-card")}
            >
              Max
            </button>
          </div>
          <p id="v2-withdraw-note" role={problem ? "alert" : undefined} className={cn("mt-2 px-1 text-[11px] font-medium", problem ? "text-destructive" : "text-muted-foreground")}>
            {problem || `Min ${formatPoints(MIN_WITHDRAWAL)} pts · Max ${formatPoints(MAX_WITHDRAWAL)} pts per withdrawal`}
          </p>
        </div>
        <section aria-label="Send to">
          <h2 className="mb-2 text-[14px] font-bold text-muted-foreground">Send to</h2>
          {account ? (
            <div className="flex items-center gap-3 rounded-[20px] border bg-card p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-[14px] font-bold text-warning-foreground dark:text-warning">{account.bankName.slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">{account.bankName}</span>
                <span className="block text-[12px] text-muted-foreground">{maskAccount(account.accountNumber)}</span>
              </span>
              {p.accounts.length > 1 && <button type="button" onClick={() => setPicking(true)} className="text-[14px] font-bold text-primary">Change</button>}
            </div>
          ) : (
            <p className="rounded-[20px] border bg-card p-4 text-[13px] text-muted-foreground">Add a bank account from the Me page before withdrawing.</p>
          )}
        </section>
        <dl className="space-y-3 rounded-[20px] bg-secondary p-4 text-[13px]" aria-label="Summary">
          <ReceiptRow label="Amount"><PointsAmount value={amount} /></ReceiptRow>
          <ReceiptRow label="Fee"><span className="text-primary">Free</span></ReceiptRow>
          <ReceiptRow label="Arrives">Within minutes</ReceiptRow>
          <div className="flex items-center justify-between border-t pt-3 text-[14px] font-semibold">
            <dt>You'll receive</dt>
            <dd className="text-[16px]"><PointsAmount value={amount} /></dd>
          </div>
        </dl>
      </main>
      <div className="shrink-0 space-y-2 px-5 pb-6 pt-2">
        <button type="button" className={v2Primary} disabled={!ready} onClick={() => { setPin(""); setPinError(false); setPinOpen(true); }}>
          {amountText ? `Withdraw ${formatPoints(amount)} pts` : "Withdraw"}
        </button>
        <button type="button" className={v2Ghost} onClick={p.onCancel}>Cancel</button>
      </div>

      {picking && (
        <BottomSheet label="Choose bank account" onClose={() => setPicking(false)}>
          <SheetTitle title="Choose bank account" onClose={() => setPicking(false)} />
          <ul className="mt-4 space-y-2">
            {p.accounts.map((a) => (
              <li key={a.id}>
                <button
                  type="button" aria-pressed={String(a.id) === accountId} onClick={() => { setAccountId(String(a.id)); setPicking(false); }}
                  className={cn("flex w-full items-center gap-3 rounded-[20px] border bg-card p-3.5 text-left", String(a.id) === accountId && "border-primary")}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{a.bankName}</span>
                    <span className="block text-[12px] text-muted-foreground">{maskAccount(a.accountNumber)}</span>
                  </span>
                  {String(a.id) === accountId && <Check className="h-5 w-5 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}

      {pinOpen && (
        <BottomSheet label="Enter your transaction PIN" onClose={() => setPinOpen(false)}>
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><KeyRound className="h-6 w-6" /></span>
            {p.pinSet ? (
              <>
                <h2 className="mt-4 text-[20px] font-bold leading-7">Enter your transaction PIN</h2>
                <p className="mt-2 text-[12px] text-muted-foreground">Confirm {formatPoints(amount)} pts to {account?.bankName} {account && maskAccount(account.accountNumber)}</p>
                <div className="mt-4"><PinDots length={PIN_LENGTH} filled={pin.length} /></div>
                <p role="alert" className="mt-2 min-h-4 text-[12px] text-destructive">{pinError ? "Incorrect PIN. Try again." : ""}</p>
                <div className="mt-2"><Keypad onDigit={addDigit} onDelete={() => setPin((v) => v.slice(0, -1))} /></div>
                <button type="button" onClick={p.onSecurity} className="mt-4 text-[14px] font-bold text-primary">Forgot PIN?</button>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-[20px] font-bold leading-7">Set your transaction PIN first</h2>
                <p className="mt-2 text-[13px] text-muted-foreground">Withdrawals are approved with your {PIN_LENGTH}-digit Transaction PIN. Create it in Security, then come back.</p>
                <button type="button" className={cn(v2Primary, "mt-5")} onClick={p.onSecurity}>Go to Security</button>
              </>
            )}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
