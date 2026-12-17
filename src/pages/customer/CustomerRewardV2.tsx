import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownLeft, CheckCircle, Copy, Gift, Info, Timer, Trophy, Users, XCircle } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet, Points, SheetHead } from "@/components/customer/sell/SellParts";
import { primaryPill, ScreenHeader, Segmented } from "@/components/customer/ranking/RankingParts";
import { Input } from "@/components/ui/input";
import { LIMIT_REACHED_CODES, rewardHistory } from "@/data/customerRewardsMock";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { formatDateTime } from "@/lib/dateTime";
import { getReferralBonus } from "@/lib/referralBonus";
import { cn, maskAlias } from "@/lib/utils";
import {
  activityEnd, claimTier, creditedTotal, formatCountdown, maxReward, ME_REWARD_ALIAS, pointsLabel, progressPercent,
  resetRewardState, showRewardIcon, STATUS_LABEL, successfulCount, successfulTotal, tierRequirement, tierStatus,
  updateParticipant, useRewardState, type Participant, type RewardConfig, type TierStatus,
} from "@/lib/newUserReward";

const TABS = ["new-user", "referral", "history"] as const;
type Tab = (typeof TABS)[number];
const PAGE = "/customer/reward-v2";
const card = "rounded-2xl border bg-card p-4";

const STATUS_STYLE: Record<TierStatus, string> = {
  not_qualified: "bg-secondary text-muted-foreground",
  ready: "bg-accent/15 text-accent",
  claimed: "bg-success/15 text-success",
  in_review: "bg-warning/15 text-warning",
  rejected: "bg-destructive/10 text-destructive",
  expired: "bg-secondary text-muted-foreground",
};

/** V2 Rewards: the New User Reward, referrals and reward history on one screen. */
export default function CustomerRewardV2() {
  const { destination } = useCustomerNavigation();
  const [params] = useSearchParams();
  const { config, participants } = useRewardState();
  const [now, setNow] = useState(() => Date.now());
  const [showInfo, setShowInfo] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const me = participants.find((p) => p.alias === ME_REWARD_ALIAS);
  const newUserOpen = !!me && config.enabled;
  const asked = params.get("tab") as Tab | null;
  const fallback: Tab = me && showRewardIcon(me, config, now) ? "new-user" : "referral";
  const tab: Tab = asked && TABS.includes(asked) && (asked !== "new-user" || newUserOpen) ? asked : newUserOpen ? fallback : "referral";

  const newUserEarned = me ? creditedTotal(me) : 0;
  const ranking = rewardHistory.filter((r) => r.type === "ranking").reduce((s, r) => s + r.amount, 0);
  const referral = rewardHistory.filter((r) => r.type === "referral").reduce((s, r) => s + r.amount, 0);
  const bonus = getReferralBonus();

  const tabs = [
    ...(newUserOpen ? [{ id: "new-user" as Tab, text: "New user" }] : []),
    { id: "referral" as Tab, text: "Referrals" },
    { id: "history" as Tab, text: "History" },
  ];

  return (
    <div className="relative mx-auto flex h-[100dvh] max-w-md flex-col border-x bg-background">
      <ScreenHeader
        title="Rewards"
        backTo={destination("/customer")}
        right={
          <button type="button" onClick={() => setShowInfo(true)} className="flex items-center gap-1.5 px-2 py-2 text-[15px] font-medium text-accent">
            <Info className="h-[18px] w-[18px]" /> How it works
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto pb-10">
        <section className="rank-hero mx-5 rounded-3xl p-5" aria-label="Total rewards">
          <p className="text-[13px] opacity-85">Total rewards earned</p>
          <p className="font-heading text-4xl font-bold tracking-tight" data-testid="rewards-total"><Points value={ranking + referral + newUserEarned} /></p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[["New user", newUserEarned], ["Ranking", ranking], ["Referral", referral]].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white/12 px-1 py-2">
                <dd className="font-heading text-[15px] font-bold"><Points value={value as number} /></dd>
                <dt className="text-[11px] opacity-80">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-5">
          <Segmented label="Rewards sections" options={tabs.map((t) => ({ to: `${PAGE}?tab=${t.id}`, text: t.text, active: tab === t.id }))} />
        </div>

        <div className="mt-5 space-y-4 px-5">
          {tab === "new-user" && me && <NewUserPanel me={me} config={config} now={now} onTick={() => setNow(Date.now())} />}
          {tab === "referral" && <ReferralPanel />}
          {tab === "history" && <HistoryPanel me={me} config={config} />}
        </div>
      </div>

      {showInfo && (
        <BottomSheet label="How rewards work" onClose={() => setShowInfo(false)}>
          <SheetHead title="How rewards work" onClose={() => setShowInfo(false)} />
          <ul className="space-y-3.5 pt-4">
            {[
              ...(newUserOpen ? [{ icon: Gift, title: "New user reward", desc: `Trade within ${config.windowDays} days of registering and claim up to ${pointsLabel(maxReward(config))} as your successful trades add up.` }] : []),
              { icon: Trophy, title: "Ranking rewards", desc: "Earn rewards based on your trading volume in each round (1st–15th and 16th–end of month)." },
              { icon: Users, title: "Referral rewards", desc: "Share your referral code and earn an automatic bonus when a friend completes their first trade." },
              { icon: CheckCircle, title: "Invite limit", desc: bonus.maxReferralsPerUser > 0 ? `You can earn referral bonuses for up to ${bonus.maxReferralsPerUser} invited friends.` : "There's no limit on how many friends you can invite." },
            ].map((s) => (
              <li key={s.title} className="flex gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent"><s.icon className="h-[18px] w-[18px]" /></span>
                <div>
                  <p className="text-[15px] font-semibold">{s.title}</p>
                  <p className="text-[13px] leading-snug text-muted-foreground">{s.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}
    </div>
  );
}

function NewUserPanel({ me, config, now, onTick }: { me: Participant; config: RewardConfig; now: number; onTick: () => void }) {
  const total = successfulTotal(me, config);
  const end = activityEnd(me, config);
  const claim = (tierId: string, reward: number) => {
    updateParticipant(ME_REWARD_ALIAS, (p) => claimTier(p, tierId, config, Date.now()));
    toast.success(me.suspicious ? "Claim received — it will be credited after review." : `${pointsLabel(reward)} credited to your account.`);
  };
  const addOrder = (status: "success" | "cancelled") => {
    updateParticipant(ME_REWARD_ALIAS, (p) => ({
      ...p, orders: [...p.orders, { id: `ORD-${8000 + p.orders.length}`, amount: 60_000, status, at: Date.now() }],
    }));
    onTick();
  };

  return (
    <>
      <section className={card} aria-label="Reward progress">
        <p className="text-[13px] text-muted-foreground">
          Trade within {config.windowDays} days of registering and earn up to <Points value={maxReward(config)} />.
        </p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Total successful trades</p>
            <p className="font-heading text-3xl font-bold tracking-tight" data-testid="reward-total"><Points value={total} /></p>
          </div>
          <p className="pb-1 text-xs text-muted-foreground">{successfulCount(me, config)} successful order(s)</p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
          role="progressbar" aria-label="Progress to the top reward" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent(total, config))}
        >
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progressPercent(total, config)}%` }} />
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px] font-medium">
          <Timer className="h-4 w-4 text-accent" />
          {now >= end ? "Activity ended" : `Ends in ${formatCountdown(end - now)}`}
          <span className="font-normal text-muted-foreground">· {formatDateTime(end)}</span>
        </p>
      </section>

      <ul className="space-y-2.5" aria-label="Reward tiers">
        {config.tiers.map((t) => {
          const status = tierStatus(me, t, config, now);
          const settled = status === "claimed" || status === "in_review" || status === "rejected";
          return (
            <li key={t.id} data-testid={`reward-tier-${t.id}`} className="flex items-center gap-3 rounded-2xl border bg-card p-3.5">
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", status === "ready" || status === "claimed" ? "bg-accent/15 text-accent" : "bg-secondary text-muted-foreground")}>
                <Gift className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-lg font-bold leading-tight"><Points value={t.reward} /></p>
                <p className="text-xs text-muted-foreground">{tierRequirement(t)}</p>
                <span className={cn("mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>
              </div>
              <button
                type="button" disabled={status !== "ready"} onClick={() => claim(t.id, t.reward)}
                aria-label={`${status === "claimed" ? "Claimed" : "Claim"} ${pointsLabel(t.reward)}`}
                className={cn("h-10 shrink-0 rounded-full px-5 text-sm font-semibold", status === "ready" ? "bg-accent text-accent-foreground hover:bg-accent/90" : "cursor-not-allowed bg-secondary text-muted-foreground")}
              >
                {settled ? (status === "claimed" ? "Claimed" : STATUS_LABEL[status]) : "Claim"}
              </button>
            </li>
          );
        })}
      </ul>

      <section className={cn(card, "text-xs text-muted-foreground")} aria-label="Reward rules">
        <h2 className="mb-2 font-heading text-sm font-semibold text-foreground">Rules</h2>
        <ol className="list-decimal space-y-1.5 pl-4">
          <li>The activity is valid for {config.windowDays} days after registration.</li>
          <li>Successful transaction amounts add up during the activity. Claim each reward once you meet its requirement.</li>
          <li>Each reward can be claimed only once.</li>
          <li>Only successful transactions count. Failed, cancelled or invalid orders are excluded.</li>
          <li>Earn up to <Points value={maxReward(config)} /> by completing all {config.tiers.length} rewards.</li>
        </ol>
      </section>

      <section className="rounded-2xl border border-dashed p-4 text-xs" aria-label="Prototype controls">
        <p className="mb-2 text-muted-foreground">Prototype: simulate orders created by an agent</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => addOrder("success")}>Add successful 60,000-point order</button>
          <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => addOrder("cancelled")}>Add cancelled order</button>
          <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => { resetRewardState(); onTick(); }}>Start over</button>
        </div>
      </section>
    </>
  );
}

function ReferralPanel() {
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const bonus = getReferralBonus();
  const used = rewardHistory.filter((r) => r.type === "referral").length;

  const copy = () => {
    navigator.clipboard?.writeText(ME_REWARD_ALIAS);
    setCopied(true);
    toast.success("Referral code copied!");
    setTimeout(() => setCopied(false), 2000);
  };
  const submit = () => {
    const value = code.trim().toUpperCase();
    if (!value) return;
    if (LIMIT_REACHED_CODES.includes(value)) return setInvalid(true);
    setSubmitted(true);
    toast.success("Invite code submitted successfully!");
  };

  return (
    <>
      <section className={card} aria-label="Your referral code">
        <h2 className="font-heading text-sm font-semibold">Your referral code</h2>
        <div className="mt-3 flex items-center gap-2">
          <p className="flex-1 rounded-xl bg-secondary py-3 text-center font-heading text-xl font-bold tracking-[0.3em]">{ME_REWARD_ALIAS}</p>
          <button type="button" aria-label="Copy referral code" onClick={copy} className={cn(primaryPill, "h-12 px-4")}>
            {copied ? <CheckCircle className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {bonus.maxReferralsPerUser > 0 ? `${used} of ${bonus.maxReferralsPerUser} invites used` : `Unlimited invites — ${used} used so far`}
        </p>
      </section>

      <section className={card} aria-label="How referrals work">
        <h2 className="font-heading text-sm font-semibold">How referrals work</h2>
        <ol className="mt-3 space-y-3">
          {[
            ["Share your code", "Send your referral code to friends who trade gift cards."],
            ["Friend joins & trades", "They register with your code and complete their first trade."],
            ["You both earn", "Bonus rewards are credited to both of you automatically."],
          ].map(([title, desc], i) => (
            <li key={title} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">{i + 1}</span>
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {!submitted && (
        <section className={card} aria-label="Enter an invite code">
          <h2 className="font-heading text-sm font-semibold">Got an invite code?</h2>
          <div className="mt-3 flex gap-2">
            <Input aria-label="Invite code" placeholder="Enter code or alias" value={code} onChange={(e) => setCode(e.target.value)} className="h-11 rounded-xl" />
            <button type="button" disabled={!code.trim()} onClick={submit} className={cn(primaryPill, "h-11 shrink-0 disabled:opacity-50")}>Submit</button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {bonus.codeValidityDays > 0
              ? `Must be submitted within ${bonus.codeValidityDays} day${bonus.codeValidityDays === 1 ? "" : "s"} of registration`
              : "Can be submitted any time after registration"}
          </p>
        </section>
      )}

      {invalid && (
        <BottomSheet label="Invalid referral code" onClose={() => setInvalid(false)}>
          <div className="space-y-3 pt-2 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10"><XCircle className="h-6 w-6 text-destructive" /></span>
            <h3 className="font-heading text-lg font-semibold">Invalid referral code</h3>
            <p className="text-sm text-muted-foreground">
              This referral code is no longer valid — the inviter has already reached their invite limit
              {bonus.maxReferralsPerUser > 0 ? ` of ${bonus.maxReferralsPerUser} invites` : ""}. Please try a different code.
            </p>
            <button type="button" className={cn(primaryPill, "h-12 w-full")} onClick={() => { setCode(""); setInvalid(false); }}>Try another code</button>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

function HistoryPanel({ me, config }: { me?: Participant; config: RewardConfig }) {
  const claimed = me
    ? Object.entries(me.claims)
        .filter(([, c]) => c.status === "claimed")
        .map(([tierId, c]) => {
          const tier = config.tiers.find((t) => t.id === tierId);
          return { id: `NU-${tierId}`, kind: "new-user" as const, amount: c.amount, at: c.at, text: `New user reward — ${tier ? tierRequirement(tier).replace("Total successful transactions", "total") : tierId}` };
        })
    : [];
  const older = rewardHistory.map((r) => ({
    id: r.id, kind: r.type, amount: r.amount, at: new Date(r.date).getTime(),
    text: r.invitedAlias ? `Referral — invited ${maskAlias(r.invitedAlias)}` : r.description,
  }));
  const rows = [...claimed, ...older].sort((a, b) => b.at - a.at);

  return (
    <ul className="space-y-2.5" aria-label="Reward history">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3.5">
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", r.kind === "referral" ? "bg-warning/15 text-warning" : "bg-accent/15 text-accent")}>
            {r.kind === "ranking" ? <Trophy className="h-[18px] w-[18px]" /> : r.kind === "referral" ? <Users className="h-[18px] w-[18px]" /> : <Gift className="h-[18px] w-[18px]" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{r.text}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(r.at)}</p>
          </div>
          <p className="flex shrink-0 items-center gap-0.5 text-sm font-bold text-success"><ArrowDownLeft className="h-3.5 w-3.5" /><Points value={r.amount} /></p>
        </li>
      ))}
    </ul>
  );
}
