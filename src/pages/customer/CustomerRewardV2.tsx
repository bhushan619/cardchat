import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowDownLeft, Award, Check, CheckCircle, Clock3, Copy, Gift, Info, LockKeyhole, MessageSquare, OctagonAlert, Timer, Trophy, UserRoundPlus, Users, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet, Points } from "@/components/customer/sell/SellParts";
import { primaryPill, ScreenHeader, Segmented } from "@/components/customer/ranking/RankingParts";
import { Input } from "@/components/ui/input";
import { LIMIT_REACHED_CODES, rewardHistory } from "@/data/customerRewardsMock";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { customerRewardReturnTo } from "@/lib/customerNavigation";
import { formatDateTime } from "@/lib/dateTime";
import { getReferralBonus } from "@/lib/referralBonus";
import { cn, maskAlias } from "@/lib/utils";
import {
  activityEnd, claimTier, creditedTotal, formatCountdown, maxReward, ME_REWARD_ALIAS, pointsLabel, welcomeRewardProgress,
  STATUS_LABEL, successfulTotal, tierRequirement, tierStatus,
  updateParticipant, useRewardState, type Participant, type RewardConfig, type TierStatus,
} from "@/lib/newUserReward";

const TABS = ["new-user", "referral", "history"] as const;
type Tab = (typeof TABS)[number];
const PAGE = "/customer/reward-v2";
const card = "rounded-2xl border bg-card p-4";

/** V2 Rewards: the New User Reward, referrals and reward history on one screen. */
export default function CustomerRewardV2() {
  const { destination } = useCustomerNavigation();
  const [params] = useSearchParams();
  const { state } = useLocation();
  const returnTo = customerRewardReturnTo(params.get("returnTo"), destination("/customer"));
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
  const fallback: Tab = newUserOpen ? "new-user" : "referral";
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
    <div className="v2-main-shade relative mx-auto flex h-[100dvh] max-w-md flex-col border-x bg-background">
      <ScreenHeader
        title="Rewards"
        backTo={returnTo}
        backState={state?.rewardReturnState}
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
          <Segmented label="Rewards sections" options={tabs.map((t) => {
            const next = new URLSearchParams(params);
            next.set("tab", t.id);
            return { to: `${PAGE}?${next}`, state, text: t.text, active: tab === t.id };
          })} />
        </div>

        <div className="mt-5 space-y-4 px-5">
          {tab === "new-user" && me && <NewUserPanel me={me} config={config} now={now} closeTo={returnTo} backState={state?.rewardReturnState} />}
          {tab === "referral" && <ReferralPanel />}
          {tab === "history" && <HistoryPanel me={me} config={config} />}
        </div>
      </div>

      {showInfo && (
        <BottomSheet label="How rewards work" onClose={() => setShowInfo(false)}>
          <div className="v2-rewards-info space-y-4">
            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <h2 className="text-xl font-bold leading-7">How rewards work</h2>
                <p className="text-xs text-muted-foreground">{newUserOpen ? "Three" : "Two"} ways to earn on CardChat</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setShowInfo(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <section aria-label="Ranking rewards" className="reward-info-ranking rounded-[20px] p-4">
              <div className="flex items-center gap-3">
                <span className="reward-info-ranking-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"><Award className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-base font-semibold">Ranking rewards</h3>
                  <p className="reward-info-ranking-caption text-[11px] font-medium">Based on trading volume</p>
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-4 text-muted-foreground">Earn rewards based on your trading volume in each bi-weekly period.</p>
              <div className="mt-2.5 grid grid-cols-[0.85fr_1.15fr] gap-2">
                {[["H1", "1st – 15th"], ["H2", "16th – month end"]].map(([half, dates]) => (
                  <div key={half} className="flex min-w-0 items-center gap-2 rounded-xl bg-background p-2 text-[11px] font-semibold">
                    <span className="reward-info-ranking-icon rounded-md px-1.5 py-0.5">{half}</span>
                    <span>{dates}</span>
                  </div>
                ))}
              </div>
            </section>

            <section aria-label="Referral rewards" className="reward-info-referral rounded-[20px] p-4">
              <div className="flex items-center gap-3">
                <span className="reward-info-referral-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"><Users className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-base font-semibold">Referral rewards</h3>
                  <p className="reward-info-referral-caption text-[11px] font-medium">Automatic bonus</p>
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-4 text-muted-foreground">Share your referral code with friends. You earn an automatic bonus when they complete their first trade.</p>
            </section>

            {newUserOpen && (
              <section aria-label="New user reward" className="rounded-[20px] bg-primary/10 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Gift className="h-5 w-5" /></span>
                  <div>
                    <h3 className="text-base font-semibold">New user reward</h3>
                    <p className="text-[11px] font-medium text-primary">Trade, qualify &amp; claim</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-4 text-muted-foreground">Trade within {config.windowDays} days of registering and claim up to <Points value={maxReward(config)} /> as your successful trades add up.</p>
              </section>
            )}

            <section aria-label="Good to know" className="rounded-[20px] border py-3">
              <h3 className="px-4 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Good to know</h3>
              {[
                { icon: MessageSquare, title: "Invite code", badge: bonus.codeValidityDays > 0 ? `${bonus.codeValidityDays} days` : "Any time", desc: bonus.codeValidityDays > 0 ? `Enter a friend's code within ${bonus.codeValidityDays} day${bonus.codeValidityDays === 1 ? "" : "s"} of registration. After that, it can't be changed.` : "Enter a friend's code any time after registration." },
                { icon: UserRoundPlus, title: "Invite limit", badge: bonus.maxReferralsPerUser > 0 ? `${bonus.maxReferralsPerUser} friends` : "Unlimited", desc: bonus.maxReferralsPerUser > 0 ? `You can earn referral bonuses for up to ${bonus.maxReferralsPerUser} invited friends.` : "There's no limit on how many friends you can invite." },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-muted-foreground"><item.icon className="h-[18px] w-[18px]" /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-semibold">{item.title}</h4>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">{item.badge}</span>
                    </div>
                    <p className="mt-0.5 text-xs leading-4 text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </section>

            <button type="button" onClick={() => setShowInfo(false)} className={cn(primaryPill, "h-14 w-full")}>Got it</button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export function NewUserPanel({ me, config, now, onClose, closeTo = "/customer/home-v2", backState }: { me: Participant; config: RewardConfig; now: number; onClose?: () => void; closeTo?: string; backState?: unknown }) {
  const total = successfulTotal(me, config);
  const end = activityEnd(me, config);
  const expired = now >= end;
  const progress = welcomeRewardProgress(total, config);
  const tiers = config.tiers.map(tier => ({ tier, status: tierStatus(me, tier, config, now) }));
  const ready = tiers.find(t => t.status === "ready");
  const nextGoal = tiers.find(t => t.status === "not_qualified");
  const reviews = tiers.filter(t => t.status === "in_review");
  const rejected = tiers.find(t => t.status === "rejected");
  const claim = () => {
    if (!ready) return;
    updateParticipant(ME_REWARD_ALIAS, p => claimTier(p, ready.tier.id, config, Date.now()));
    toast.success(me.suspicious ? "Claim received — it will be credited after review." : `${pointsLabel(ready.tier.reward)} credited to your account.`);
  };
  const labels: Record<TierStatus, string> = { not_qualified: "Locked", ready: "Ready to claim", claimed: "Claimed", in_review: "Under review", rejected: "Rejected", expired: "Expired" };
  if (expired) return (
    <section className="v2-welcome-bonus space-y-5" aria-label="7-Day Welcome Bonus">
      <header className="-mx-5 flex items-center justify-between gap-3 bg-secondary/50 px-5 py-5">
        <div>
          <h2 className="text-base font-semibold text-muted-foreground">{config.windowDays}-Day Welcome Bonus</h2>
          <p className="mt-2 text-[30px] font-bold tracking-tight">Bonus expired</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border bg-secondary px-3 py-2 text-sm text-muted-foreground"><Clock3 className="h-4 w-4" />Time left <strong>00:00:00</strong></p>
        </div>
        <span role="img" aria-label="Expired welcome gift" className="shrink-0 text-[72px] grayscale opacity-60">🎁</span>
      </header>
      <section aria-label="Final reward progress">
        <p className="text-sm text-muted-foreground">Final successful trade total</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <strong className="text-[28px] tracking-tight" data-testid="reward-total"><Points value={total} /></strong>
          <span className="text-sm text-muted-foreground">/ <Points value={progress.target} /></span>
          <span className="ml-auto text-sm font-semibold text-muted-foreground">{progress.percent}%</span>
        </div>
        <div role="progressbar" aria-label="Final trade progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-muted-foreground/50" style={{ width: `${progress.percent}%` }} /></div>
        <p className="mt-3 text-sm text-muted-foreground">You claimed <strong className="text-foreground"><Points value={creditedTotal(me)} /></strong> during your first {config.windowDays} days.</p>
      </section>
      <table className="w-full text-left text-sm" aria-label="Final reward tiers">
        <thead className="bg-secondary/60 text-xs text-muted-foreground"><tr><th className="rounded-l-xl px-2 py-3 font-semibold">Trade total</th><th className="px-2 py-3 font-semibold">Reward</th><th className="rounded-r-xl px-2 py-3 text-right font-semibold">Status</th></tr></thead>
        <tbody>{tiers.map(({ tier, status }) => {
          const Icon = status === "claimed" ? Check : status === "expired" || status === "in_review" ? Clock3 : status === "rejected" ? X : LockKeyhole;
          return <tr key={tier.id} data-testid={`reward-tier-${tier.id}`} className="border-b">
            <td className="px-2 py-4">{tier.threshold === 0 ? <><span className="font-medium">First trade</span><span className="mt-1 block text-xs text-muted-foreground">Any amount</span></> : <span className="text-muted-foreground"><Points value={tier.threshold} />+</span>}</td>
            <td className={cn("px-2 py-4 font-semibold", status !== "claimed" && "text-muted-foreground")}><Points value={tier.reward} /></td>
            <td className="px-2 py-4 text-right"><span className={cn("inline-flex items-center justify-end gap-1 whitespace-nowrap text-xs", status === "claimed" ? "text-accent" : "text-muted-foreground", status === "expired" && "rounded-full bg-secondary px-2 py-1.5")}><Icon className="h-3.5 w-3.5 shrink-0" />{status === "not_qualified" ? "Not Qualified" : labels[status]}</span></td>
          </tr>;
        })}</tbody>
      </table>
      <p className="text-center text-sm text-muted-foreground">Your {config.windowDays} days are up. Unclaimed rewards have expired.</p>
      {onClose ? <button type="button" onClick={onClose} className="h-14 w-full rounded-full border font-semibold">Close</button> : <Link to={closeTo} state={backState} className="flex h-14 w-full items-center justify-center rounded-full border font-semibold">Close</Link>}
    </section>
  );
  return (
    <section className="v2-welcome-bonus space-y-5" aria-label="7-Day Welcome Bonus">
      <header className="flex items-center gap-3">
        <span role="img" aria-label="Welcome gift" className="text-[52px] leading-none">🎁</span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-accent">{config.windowDays}-Day Welcome Bonus</h2>
          <p className="mt-1 text-[23px] font-bold tracking-tight">Earn up to <Points value={maxReward(config)} className="text-accent" /></p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs text-warning"><Clock3 className="h-3.5 w-3.5" />Ends in {formatCountdown(end - now)}</p>
        </div>
      </header>
      {reviews.length > 0 && <div role="status" className="v2-reward-review flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-4"><Clock3 className="h-4 w-4 shrink-0" /><p>Your <Points value={reviews.reduce((sum, r) => sum + r.tier.reward, 0)} /> is under review. We'll update you soon.</p></div>}
      {rejected && <div role="status" className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs leading-4 text-destructive"><OctagonAlert className="h-4 w-4 shrink-0" /><p>{rejected.tier.threshold === 0 ? "Your first trade reward was not approved." : "A reward claim was not approved."} Other rewards are still open.</p></div>}
      <section className="rounded-2xl border bg-card p-4" aria-label="Reward progress">
        <div className="flex items-center justify-between text-xs"><p className="text-muted-foreground">Your trade total</p><span className="rounded-full bg-accent/10 px-2 py-0.5 font-semibold text-accent">{progress.percent}%</span></div>
        <p className="mt-3 flex flex-wrap items-baseline gap-2"><span className="text-[26px] font-bold tracking-tight" data-testid="reward-total"><Points value={total} /></span><span className="text-sm text-muted-foreground">/ {progress.target.toLocaleString("en-US")}</span></p>
        <div className="mt-2 flex gap-1" role="progressbar" aria-label="Progress to the next reward" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
          {Array.from({ length: 5 }, (_, i) => <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(0, Math.min(100, progress.percent * 5 - i * 100))}%` }} /></span>)}
        </div>
        <p className="mt-2.5 text-xs text-muted-foreground">{progress.next ? <>Trade <Points value={progress.remaining} className="font-semibold text-foreground" /> more to unlock <Points value={progress.next.reward} className="font-semibold text-foreground" /></> : "You've reached all trading milestones."}</p>
      </section>
      <section aria-label="Reward milestones">
        <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Reward milestones</h3><p className="text-xs text-muted-foreground">Up to {maxReward(config).toLocaleString("en-US")} pts</p></div>
        <ul aria-label="Reward tiers">
          {tiers.map(({ tier, status }, index) => {
            const highlighted = ready ? ready.tier.id === tier.id : nextGoal?.tier.id === tier.id;
            const next = status === "not_qualified" && nextGoal?.tier.id === tier.id;
            const Icon = status === "claimed" ? Check : status === "in_review" ? Clock3 : status === "rejected" ? X : status === "ready" || next ? Gift : LockKeyhole;
            const tone = status === "claimed" || status === "ready" || next ? "text-accent" : status === "in_review" ? "text-warning" : status === "rejected" ? "text-destructive" : "text-muted-foreground";
            return <li key={tier.id} data-testid={`reward-tier-${tier.id}`} className={cn("relative flex min-h-[56px] items-center gap-3 rounded-xl border px-2 py-2", highlighted ? "border-accent/70" : "border-transparent", status === "ready" && highlighted && "bg-accent/5")}>
              {index < tiers.length - 1 && <span className="absolute left-[18px] top-8 h-8 w-0.5 bg-border" />}
              <span className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", tone, status === "claimed" || status === "ready" ? "bg-accent text-accent-foreground" : status === "in_review" ? "bg-warning/10" : status === "rejected" ? "bg-destructive/5" : next ? "border border-accent bg-card" : "bg-secondary")}><Icon className="h-3.5 w-3.5" /></span>
              <div className="min-w-0 flex-1"><p className={cn("text-sm font-semibold", status === "not_qualified" && !next && "text-muted-foreground")}>{tier.threshold === 0 ? "First trade" : `Reach ${tier.threshold.toLocaleString("en-US")}`}</p><p className={cn("mt-0.5 text-xs", tone)}>{next ? "Next goal" : labels[status]}</p></div>
              <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", status === "claimed" || status === "ready" || next ? "bg-accent/10 text-accent" : status === "in_review" ? "bg-warning/10 text-warning" : "bg-secondary text-muted-foreground", status === "rejected" && "line-through")}><Points value={tier.reward} plus /></span>
            </li>;
          })}
        </ul>
      </section>
      <p className="text-center text-xs text-muted-foreground">Claim each tier once within your {config.windowDays} days.</p>
      {ready ? <button type="button" onClick={claim} className={cn(primaryPill, "h-14 w-full")} aria-label={`Claim ${ready.tier.reward.toLocaleString("en-US")}`}>Claim {ready.tier.reward.toLocaleString("en-US")}</button> : <Link to="/customer/sell-v2" className={cn(primaryPill, "flex h-14 w-full items-center justify-center")}>Trade now</Link>}
    </section>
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
