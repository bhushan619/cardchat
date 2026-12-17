import { useEffect, useState } from "react";
import { ChevronLeft, Gift, Timer } from "lucide-react";
import { toast } from "sonner";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { formatDateTime } from "@/lib/dateTime";
import { cn } from "@/lib/utils";
import {
  activityEnd, claimTier, creditedTotal, formatCountdown, maxReward, ME_REWARD_ALIAS, naira, progressPercent,
  resetRewardState, STATUS_LABEL, successfulCount, successfulTotal, tierRequirement, tierStatus, updateParticipant,
  useRewardState, type TierStatus,
} from "@/lib/newUserReward";

const STATUS_STYLE: Record<TierStatus, string> = {
  not_qualified: "bg-secondary text-muted-foreground",
  ready: "bg-accent/15 text-accent",
  claimed: "bg-success/15 text-success",
  in_review: "bg-warning/15 text-warning",
  rejected: "bg-destructive/10 text-destructive",
  expired: "bg-secondary text-muted-foreground",
};

export default function CustomerRewardV2() {
  const { navigate } = useCustomerNavigation();
  const { config, participants } = useRewardState();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const me = participants.find((p) => p.alias === ME_REWARD_ALIAS);
  if (!me || !config.enabled) {
    return (
      <div className="mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-center gap-4 border-x bg-background p-8 text-center">
        <p className="text-sm text-muted-foreground">The New User Reward is not running right now.</p>
        <button className="text-sm font-medium text-accent" onClick={() => navigate("/customer")}>Back to Home</button>
      </div>
    );
  }

  const total = successfulTotal(me, config);
  const count = successfulCount(me, config);
  const end = activityEnd(me, config);
  const ended = now >= end;

  const claim = (tierId: string, reward: number) => {
    updateParticipant(ME_REWARD_ALIAS, (p) => claimTier(p, tierId, config, Date.now()));
    toast.success(me.suspicious ? "Claim received — it will be credited after review." : `${naira(reward)} credited to your account.`);
  };
  const addOrder = (status: "success" | "cancelled") => {
    updateParticipant(ME_REWARD_ALIAS, (p) => ({
      ...p,
      orders: [...p.orders, { id: `ORD-${8000 + p.orders.length}`, amount: 60_000, status, at: Date.now() }],
    }));
    setNow(Date.now());
  };

  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col border-x bg-background">
      <header className="flex shrink-0 items-center gap-2 border-b px-3 py-3">
        <button type="button" aria-label="Back" onClick={() => navigate("/customer")} className="rounded-full p-1.5 hover:bg-secondary">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <h1 className="font-heading text-lg font-semibold">New User Reward</h1>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-10">
        <section className="rank-hero rounded-2xl p-5" aria-label="Reward progress">
          <p className="text-sm opacity-90">
            Trade within {config.windowDays} days of registering and earn up to {naira(maxReward(config))}.
          </p>
          <p className="mt-4 text-xs opacity-80">Total successful trades</p>
          <p className="font-heading text-4xl font-bold" data-testid="reward-total">{naira(total)}</p>
          <p className="mt-1 text-xs opacity-80">{count} successful order(s)</p>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/25"
            role="progressbar" aria-label="Progress to the top reward" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(progressPercent(total, config))}
          >
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${progressPercent(total, config)}%` }} />
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-sm">
            <Timer className="h-4 w-4" />
            {ended ? "Activity ended" : `Ends in ${formatCountdown(end - now)}`}
            <span className="opacity-75">· {formatDateTime(end)}</span>
          </p>
        </section>

        <section aria-label="Reward tiers">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-heading text-base font-semibold">Rewards</h2>
            <p className="text-xs text-muted-foreground">Claimed {naira(creditedTotal(me))}</p>
          </div>
          <ul className="space-y-2.5">
            {config.tiers.map((t) => {
              const status = tierStatus(me, t, config, now);
              const done = status === "claimed" || status === "in_review" || status === "rejected";
              return (
                <li key={t.id} data-testid={`reward-tier-${t.id}`} className="flex items-center gap-3 rounded-2xl border bg-card p-3.5">
                  <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", status === "ready" || status === "claimed" ? "bg-accent/15 text-accent" : "bg-secondary text-muted-foreground")}>
                    <Gift className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-lg font-bold leading-tight">{naira(t.reward)}</p>
                    <p className="text-xs text-muted-foreground">{tierRequirement(t)}</p>
                    <span className={cn("mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[status])}>
                      {STATUS_LABEL[status]}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={status !== "ready"}
                    onClick={() => claim(t.id, t.reward)}
                    aria-label={`${status === "claimed" ? "Claimed" : "Claim"} ${naira(t.reward)}`}
                    className={cn(
                      "h-10 shrink-0 rounded-full px-5 text-sm font-semibold",
                      status === "ready" ? "bg-accent text-white hover:brightness-95" : "cursor-not-allowed bg-secondary text-muted-foreground",
                    )}
                  >
                    {done ? (status === "claimed" ? "Claimed" : STATUS_LABEL[status]) : "Claim"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border bg-card p-4 text-xs text-muted-foreground" aria-label="Reward rules">
          <h2 className="mb-2 font-heading text-sm font-semibold text-foreground">Rules</h2>
          <ol className="list-decimal space-y-1.5 pl-4">
            <li>The activity is valid for {config.windowDays} days after registration.</li>
            <li>Successful transaction amounts add up during the activity. Claim each reward once you meet its requirement.</li>
            <li>Each reward can be claimed only once.</li>
            <li>Only successful transactions count. Failed, cancelled or invalid orders are excluded.</li>
            <li>Earn up to {naira(maxReward(config))} by completing all {config.tiers.length} rewards.</li>
          </ol>
        </section>

        <section className="rounded-2xl border border-dashed p-4 text-xs" aria-label="Prototype controls">
          <p className="mb-2 text-muted-foreground">Prototype: simulate orders created by an agent</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => addOrder("success")}>Add successful ₦60,000 order</button>
            <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => addOrder("cancelled")}>Add cancelled order</button>
            <button type="button" className="rounded-full border px-3 py-1.5 font-medium" onClick={() => { resetRewardState(); setNow(Date.now()); }}>Start over</button>
          </div>
        </section>
      </div>
    </div>
  );
}
