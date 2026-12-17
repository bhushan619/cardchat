import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, History, Info } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { BottomSheet, Points, SheetHead } from "@/components/customer/sell/SellParts";
import {
  LeaderCard, PointMark, primaryPill, RankBadge, ScreenHeader, Segmented, TierCard,
} from "@/components/customer/ranking/RankingParts";
import { cn } from "@/lib/utils";
import {
  bestFinish, compactVolume, CURRENT_ROUND, formatWhole, gapToTenth, highestAward, maskAlias, ME_ALIAS,
  MY_HISTORY, ordinal, rankTraders, roundLabel, ROUND_TRADERS, tierFor, tierLevel, tierProgress,
  top10Finishes, totalTimes, V2_TIERS, volumeAwards, type RankedTrader,
} from "@/lib/rankingV2";

const VIEWS = ["overview", "board", "records", "rules"] as const;
type View = (typeof VIEWS)[number];
const ME_PAGE = "/customer/me-v2";
const SELL_PAGE = "/customer/sell-v2";
const tierShort = (threshold: number) => compactVolume(threshold);

function RulesLink({ to }: { to: string }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 px-2 py-2 text-[15px] font-medium text-accent">
      <Info className="h-[18px] w-[18px]" /> Rules
    </Link>
  );
}

function BoardTable({ rows, highlightFirst }: { rows: RankedTrader[]; highlightFirst?: boolean }) {
  return (
    <div>
      <div className="grid grid-cols-[3.5rem_1fr_auto_5.5rem] gap-2 border-b px-1 pb-2 text-[13px] text-muted-foreground">
        <span>Rank</span><span>Trader</span><span className="text-right">Volume</span><span className="text-right">Tier reward</span>
      </div>
      <ul>
        {rows.map((t, i) => {
          const mine = t.alias === ME_ALIAS;
          const strong = (highlightFirst && i === 0) || mine;
          return (
            <li
              key={t.alias} id={mine ? "my-rank-row" : undefined}
              className={cn(
                "grid grid-cols-[3.5rem_1fr_auto_5.5rem] items-center gap-2 px-1 py-3 text-[15px] tabular-nums",
                strong ? "rounded-xl bg-accent/10 font-semibold text-accent" : "border-b border-border/60",
              )}
            >
              <RankBadge rank={t.rank} />
              <span className="truncate font-medium">
                {maskAlias(t.alias)}
                {mine && <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">You</span>}
              </span>
              <span className="text-right">{formatWhole(t.volume)}</span>
              <span className={cn("text-right", !strong && "text-accent")}>{formatWhole(t.reward)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** New-version leaderboard: overview, full board, personal records and rules, beside the current ranking page. */
export default function CustomerRankingV2() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("view") as View | null;
  const view: View = requested && VIEWS.includes(requested) ? requested : "overview";
  const tab = params.get("tab");
  const focusMe = params.get("focus") === "me";
  const unranked = params.get("as") === "unranked";

  const [pick, setPick] = useState(1);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const ranked = useMemo(
    () => rankTraders(unranked ? ROUND_TRADERS.filter((t) => t.alias !== ME_ALIAS) : ROUND_TRADERS),
    [unranked],
  );
  const me = ranked.find((t) => t.alias === ME_ALIAS) ?? null;
  const myVolume = me?.volume ?? 0;
  const progress = tierProgress(myVolume);
  const period = roundLabel(CURRENT_ROUND);
  const top10 = ranked.slice(0, 10);
  const picked = top10[pick - 1] ?? top10[0];

  const to = (target: View, extra: Record<string, string> = {}) => {
    const next = new URLSearchParams(extra);
    if (target !== "overview") next.set("view", target);
    if (unranked) next.set("as", "unranked");
    const query = next.toString();
    return `/customer/ranking-v2${query ? `?${query}` : ""}`;
  };

  useEffect(() => {
    if (view === "board" && tab === "all" && focusMe) {
      document.getElementById("my-rank-row")?.scrollIntoView({ block: "center" });
    }
  }, [view, tab, focusMe]);
  useEffect(() => { setOpenRow(null); }, [view, tab]);

  const shell = (children: ReactNode) => (
    <div className="relative mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden border-x bg-background">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-accent/15 to-transparent" />
      {children}
    </div>
  );

  if (view === "rules") {
    const current = tierFor(myVolume);
    return shell(
      <>
        <ScreenHeader title="Ranking rules" subtitle={period} backTo={to("overview")} />
        <div className="relative flex-1 overflow-y-auto px-5 pb-6">
          <h2 className="mt-3 font-heading text-xl font-bold">Two rounds a month</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            Each round runs from the 1st to the 15th or from the 16th to the last day of the month.
          </p>
          <div className="mt-7 flex items-end justify-between border-b pb-3">
            <h2 className="font-heading text-xl font-bold">Volume tiers</h2>
            <span className="text-[13px] text-muted-foreground">Reward in points</span>
          </div>
          <ul>
            {V2_TIERS.map((tier, level) => {
              const isCurrent = current?.threshold === tier.threshold;
              return (
                <li
                  key={tier.threshold}
                  className={cn("flex items-center gap-3 px-1 py-3.5", isCurrent ? "-mx-2 rounded-2xl bg-accent/10 px-3" : "border-b border-border/60")}
                >
                  <TierCard level={level} />
                  <span className="text-[17px] font-medium tabular-nums">{formatWhole(tier.threshold)}</span>
                  {isCurrent && <span className="ml-2 rounded-full bg-accent/20 px-3 py-1 text-xs font-medium text-accent">Current</span>}
                  <span className="ml-auto text-[17px] font-semibold tabular-nums text-accent">{formatWhole(tier.reward)}</span>
                </li>
              );
            })}
          </ul>
          <h2 className="mt-7 font-heading text-xl font-bold">Top 10 awards</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            The ten highest trading volumes earn a separate rank award. The table above shows volume tier rewards only.
          </p>
          <p className="mt-5 text-[15px] font-medium text-accent">Ranks can change until the round closes.</p>
        </div>
        <div className="shrink-0 px-5 pb-5 pt-2">
          <Link to={to("board")} className={cn(primaryPill, "h-12 w-full rounded-2xl")}>View Top 10</Link>
        </div>
      </>,
    );
  }

  if (view === "records") {
    const awards = volumeAwards(MY_HISTORY);
    const finishes = top10Finishes(MY_HISTORY);
    const awardTotal = totalTimes(awards);
    const finishTotal = totalTimes(finishes);
    const byRank = tab === "top10";
    const topAward = highestAward(MY_HISTORY);
    const topFinish = bestFinish(MY_HISTORY);
    const toggle = (key: string) => setOpenRow((prev) => (prev === key ? null : key));
    const rounds = (list: typeof MY_HISTORY, note: (r: (typeof MY_HISTORY)[number]) => string) => (
      <ul className="mb-2 ml-14 space-y-1.5 rounded-xl bg-secondary/60 px-3 py-2.5 text-[13px]">
        {list.map((r) => (
          <li key={roundLabel(r)} className="flex justify-between gap-3">
            <span>{roundLabel(r)}</span><span className="text-muted-foreground">{note(r)}</span>
          </li>
        ))}
      </ul>
    );
    return shell(
      <>
        <ScreenHeader
          title="My records" backTo={to("overview")}
          right={
            <button type="button" aria-label="Round history" onClick={() => setHistoryOpen(true)} className="rounded-full p-2 hover:bg-secondary">
              <History className="h-6 w-6" />
            </button>
          }
        />
        <Segmented
          label="Record type"
          options={[
            { to: to("records"), text: `Volume · ${awardTotal}`, active: !byRank },
            { to: to("records", { tab: "top10" }), text: `Top 10 · ${finishTotal}`, active: byRank },
          ]}
        />
        <div className="relative flex-1 overflow-y-auto px-5 pb-6 pt-4">
          {!byRank && topAward && (
            <button
              type="button" onClick={() => toggle(`tier-${topAward.threshold}`)}
              className="flex w-full items-center gap-4 rounded-3xl bg-accent/10 p-5 text-left"
            >
              <TierCard level={tierLevel(topAward.threshold)} width={72} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-muted-foreground">Highest volume tier</span>
                <span className="block font-heading text-2xl font-bold">{tierShort(topAward.threshold)} tier</span>
                <span className="block text-[13px] text-muted-foreground">
                  {topAward.times} times · Latest {roundLabel(topAward.rounds[0], false)}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-accent" />
            </button>
          )}
          {byRank && topFinish && (
            <button
              type="button" onClick={() => toggle(`rank-${topFinish.rank}`)}
              className="flex w-full items-center gap-4 rounded-3xl bg-accent/10 p-5 text-left"
            >
              <RankBadge rank={topFinish.rank} large />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-muted-foreground">Best finish</span>
                <span className="block font-heading text-2xl font-bold">{ordinal(topFinish.rank)} place</span>
                <span className="block text-[13px] text-muted-foreground">
                  {topFinish.times} times · Latest {roundLabel(topFinish.rounds[0], false)}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-accent" />
            </button>
          )}

          <div className="mt-6 flex items-end justify-between">
            <h2 className="font-heading text-xl font-bold">{byRank ? "Top 10 finishes" : "Volume awards"}</h2>
            <span className="text-[15px] font-medium text-accent">{byRank ? `${finishTotal} total` : `${awardTotal} earned`}</span>
          </div>
          {!byRank && <p className="mt-1.5 text-[14px] text-muted-foreground">Based on each half-month’s trading volume.</p>}

          {!byRank ? (
            <>
              <div className="mt-5 grid grid-cols-[1fr_6rem_6.5rem_1.25rem] gap-2 border-b pb-2 text-[13px] text-muted-foreground">
                <span>Volume tier</span><span className="text-right">Tier reward</span><span className="text-center">Times earned</span><span />
              </div>
              {awards.map((a) => {
                const key = `tier-${a.threshold}`;
                const open = openRow === key;
                return (
                  <div key={key} className="border-b border-border/60">
                    <button
                      type="button" aria-expanded={open} aria-label={`${tierShort(a.threshold)} tier, earned ${a.times} times`}
                      onClick={() => toggle(key)}
                      className="grid w-full grid-cols-[1fr_6rem_6.5rem_1.25rem] items-center gap-2 py-3.5 text-left"
                    >
                      <span className="flex items-center gap-3">
                        <TierCard level={tierLevel(a.threshold)} />
                        <span className="font-heading text-lg font-bold">{tierShort(a.threshold)}</span>
                      </span>
                      <span className="text-right text-[16px] tabular-nums text-accent">{formatWhole(a.reward)}</span>
                      <span className="text-center text-lg font-semibold tabular-nums">{a.times}</span>
                      {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    {open && (a.times ? rounds(a.rounds, (r) => (r.rank ? `${ordinal(r.rank)} place` : "Outside Top 10")) : null)}
                  </div>
                );
              })}
            </>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-[3.5rem_1fr_6.5rem_1.25rem] gap-2 border-b pb-2 text-[13px] text-muted-foreground">
                <span>Rank</span><span>Last earned</span><span className="text-center">Times earned</span><span />
              </div>
              {finishes.map((f) => {
                const key = `rank-${f.rank}`;
                const open = openRow === key;
                return (
                  <div key={key} className="border-b border-border/60">
                    <button
                      type="button" aria-expanded={open} aria-label={`${ordinal(f.rank)} place, earned ${f.times} times`}
                      onClick={() => toggle(key)}
                      className="grid w-full grid-cols-[3.5rem_1fr_6.5rem_1.25rem] items-center gap-2 py-3 text-left"
                    >
                      <RankBadge rank={f.rank} />
                      <span className="text-[15px]">{f.times ? roundLabel(f.rounds[0]) : <span className="text-muted-foreground">—</span>}</span>
                      <span className={cn("text-center text-lg tabular-nums", f.times ? "font-semibold text-accent" : "text-muted-foreground")}>{f.times}</span>
                      {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    {open && (f.times
                      ? rounds(f.rounds, (r) => `${tierShort(r.tier)} tier`)
                      : <p className="mb-2 ml-14 text-[13px] text-muted-foreground">Not earned yet.</p>)}
                  </div>
                );
              })}
            </>
          )}
        </div>
        <div className="shrink-0 px-5 pb-5 pt-2">
          <Link to={to("overview")} className={cn(primaryPill, "h-12 w-full rounded-2xl")}>View current leaderboard</Link>
        </div>
        {historyOpen && (
          <BottomSheet label="Round history" onClose={() => setHistoryOpen(false)}>
            <SheetHead title="Round history" onClose={() => setHistoryOpen(false)} />
            <ul className="mt-4 divide-y">
              {MY_HISTORY.map((r) => (
                <li key={roundLabel(r)} className="flex items-center gap-3 py-2.5 text-sm">
                  <TierCard level={tierLevel(r.tier)} width={32} />
                  <span className="flex-1">{roundLabel(r)}</span>
                  <span className="font-medium">{tierShort(r.tier)} tier</span>
                  <span className="w-20 text-right text-muted-foreground">{r.rank ? `${ordinal(r.rank)} place` : "—"}</span>
                </li>
              ))}
            </ul>
          </BottomSheet>
        )}
      </>,
    );
  }

  if (view === "board") {
    const all = tab === "all";
    const gap = gapToTenth(ranked, ME_ALIAS);
    const leader = top10[0];
    return shell(
      <>
        <ScreenHeader title="Leaderboard" subtitle={`${period} · Points`} backTo={to("overview")} right={<RulesLink to={to("rules")} />} />
        <Segmented
          label="Leaderboard range"
          options={[
            { to: to("board"), text: "Top 10", active: !all },
            { to: to("board", { tab: "all" }), text: "All traders", active: all },
          ]}
        />
        <div className="relative flex-1 overflow-y-auto px-5 pb-4 pt-4">
          {leader && (
            <div className="rank-hero mb-5 flex items-center gap-4 rounded-3xl px-5 py-6">
              <p className="rank-hero-gold font-heading text-5xl font-bold leading-none">1<sup className="text-lg">st</sup></p>
              <span className="h-12 w-px bg-white/30" />
              <div className="min-w-0">
                <p className="font-heading text-xl font-bold">{maskAlias(leader.alias)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[15px]">
                  <PointMark className="rank-hero-gold h-4 w-4" /> {compactVolume(leader.volume)} traded
                </p>
              </div>
              <LeaderCard width={104} className="ml-auto" />
            </div>
          )}
          <BoardTable rows={all ? ranked : top10} highlightFirst />
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-t px-5 py-4">
          <div className="min-w-0">
            <p className="font-heading text-lg font-bold">{me ? `My rank ${me.rank}` : "Not ranked yet"}</p>
            <p className="text-[13px] text-muted-foreground">
              {!me ? "Trade this round to join the leaderboard" : gap === null ? "You are in the Top 10" : `${formatWhole(gap)} behind 10th place`}
            </p>
          </div>
          {me
            ? <Link to={to("board", { tab: "all", focus: "me" })} replace className={cn(primaryPill, "h-12 shrink-0")}>Find my rank</Link>
            : <Link to={SELL_PAGE} className={cn(primaryPill, "h-12 shrink-0")}>Sell cards <ArrowRight className="h-4 w-4" /></Link>}
        </div>
      </>,
    );
  }

  return shell(
    <>
      <ScreenHeader title="Trading leaderboard" subtitle={period} backTo={ME_PAGE} right={<RulesLink to={to("rules")} />} />
      <div className="relative flex-1 overflow-y-auto px-5 pb-6">
        {picked && (
          <section className="rank-hero rounded-3xl px-5 pb-4 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold">Top 10 traders</h2>
              <Link to={to("board")} className="flex items-center gap-1 text-[15px]">View all <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-3 flex items-center">
              <div className="min-w-0">
                <div className="flex items-center gap-4">
                  <p className="rank-hero-gold font-heading text-5xl font-bold leading-none">
                    {picked.rank}<sup className="text-lg">{ordinal(picked.rank).slice(String(picked.rank).length)}</sup>
                  </p>
                  <p className="font-heading text-2xl font-bold">{maskAlias(picked.alias)}</p>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[15px]">
                  <PointMark className="rank-hero-gold h-4 w-4" /> {compactVolume(picked.volume)} traded
                </p>
              </div>
              <LeaderCard width={118} className="ml-auto" />
            </div>
            <div role="group" aria-label="Top 10 places" className="mt-4 flex justify-between border-t border-white/25 pt-3">
              {top10.map((t) => (
                <button
                  key={t.rank} type="button" aria-pressed={t.rank === picked.rank} aria-label={`${ordinal(t.rank)} place`}
                  onClick={() => setPick(t.rank)}
                  className={cn(
                    "h-8 w-8 rounded-lg text-[15px] font-medium tabular-nums transition-colors",
                    t.rank === picked.rank ? "bg-[#fbe9b0] font-bold text-[#0a5843]" : "hover:bg-white/15",
                  )}
                >
                  {t.rank}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mt-6" aria-label="My progress">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold">My progress</h2>
            <Link to={to("records")} className="flex items-center gap-1 text-[15px] font-medium text-accent">My records <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <dl className="mt-4 grid grid-cols-[4.5rem_1fr_auto] gap-3">
            <div>
              <dt className="text-[13px] text-muted-foreground">My rank</dt>
              <dd className="mt-1 font-heading text-2xl font-bold" data-testid="my-rank">{me ? me.rank : "—"}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted-foreground">Trading volume</dt>
              <dd className="mt-1 font-heading text-2xl font-bold"><Points value={myVolume} /></dd>
            </div>
            <div className="text-right">
              <dt className="text-[13px] text-muted-foreground">Tier reward</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-accent"><Points value={me?.reward ?? 0} /></dd>
            </div>
          </dl>
          <div
            role="progressbar" aria-label="Progress to the next tier" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}
            className="mt-4 h-2 overflow-hidden rounded-full bg-accent/15"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
          </div>
          <div className="mt-2.5 flex justify-between text-[14px]">
            <span className="font-medium text-accent">
              {progress.next ? `${progress.percent}% of ${tierShort(progress.next.threshold)}` : "Top tier reached"}
            </span>
            {progress.next && <span className="text-muted-foreground">{formatWhole(progress.remaining)} more to go</span>}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-b pb-6">
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              Next reward
              <span className="font-heading text-lg font-bold text-foreground">
                {progress.next ? <Points value={progress.next.reward} /> : "—"}
              </span>
            </p>
            <Link to={SELL_PAGE} className={cn(primaryPill, "h-12")}>Sell cards <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </section>

        <section className="mt-6" aria-label="Leaderboard">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold">Leaderboard</h2>
            <Link to={to("board", { tab: "all" })} className="flex items-center gap-1 text-[15px] font-medium text-accent">Full list <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <BoardTable rows={ranked.slice(0, 3)} />
        </section>

        <label className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3 text-[13px] text-muted-foreground">
          <span><b className="text-foreground">Prototype:</b> preview with no trades this round</span>
          <Switch
            aria-label="Preview with no trades this round" checked={unranked}
            onCheckedChange={(on) => setParams((prev) => {
              const next = new URLSearchParams(prev);
              if (on) next.set("as", "unranked"); else next.delete("as");
              return next;
            }, { replace: true })}
          />
        </label>
      </div>
    </>,
  );
}
