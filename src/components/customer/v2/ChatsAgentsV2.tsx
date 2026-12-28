import { BadgeCheck, Bell, Clock, MessageSquareText, Search, ShieldBan, ShieldCheck, Star } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { formatDateTime } from "@/lib/dateTime";
import { cn } from "@/lib/utils";
import { formatDuration, MINUTE_MS } from "@/lib/orderTiming";
import { Avatar, Chip, V2TopBar, v2Page, v2Primary } from "./V2Kit";

export type AgentTier = "online" | "busy" | "saturated";
export interface V2Agent { id: number; name: string; tier: AgentTier; blocked: boolean }

export const TIER_LABEL: Record<AgentTier, { badge: string; note: string; badgeClass: string }> = {
  online: { badge: "Instant reply", note: "Available now", badgeClass: "bg-primary/10 text-primary" },
  busy: { badge: "Potential delay", note: "May take a moment", badgeClass: "bg-warning/15 text-warning-foreground dark:text-warning" },
  saturated: { badge: "Busy", note: "Long wait expected", badgeClass: "bg-secondary text-muted-foreground" },
};

function SearchBar({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex h-12 items-center gap-3 rounded-full border bg-card px-4 focus-within:border-primary">
      <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
      <input aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground" />
    </label>
  );
}

/** Keeps one search parameter in the URL without touching the others (such as the version). */
function useParam(name: string, fallback = "") {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) ?? fallback;
  const set = (next: string) => setParams((prev) => {
    const p = new URLSearchParams(prev);
    if (!next || next === fallback) p.delete(name); else p.set(name, next);
    return p;
  }, { replace: true });
  return [value, set] as const;
}

// ── Chats ──
export interface V2Chat { id: string; name: string; lastMsg: string; time: string; unread: number; hasOrder: boolean }

export function ChatsV2({ chats, active, onOpen, onAgent }: {
  chats: V2Chat[]; active: V2Agent[]; onOpen: (id: string) => void; onAgent: (agent: V2Agent) => void;
}) {
  const [query, setQuery] = useParam("q");
  const [filter, setFilter] = useParam("filter", "all");
  const unread = chats.filter((c) => c.unread > 0).length;
  const shown = chats.filter((c) => {
    if (query && !`${c.name} ${c.lastMsg}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (filter === "unread") return c.unread > 0;
    if (filter === "trades") return c.hasOrder;
    if (filter === "support") return /support/i.test(c.name);
    return true;
  });
  return (
    <div className="space-y-5 px-5 pb-8 pt-5">
      <h1 className="text-[32px] font-semibold leading-10 tracking-tight">Chats</h1>
      <SearchBar label="Search chats" value={query} onChange={setQuery} />
      {active.length > 0 && (
        <section aria-label="Active now">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Active now</h2>
          <ul className="mt-3 flex gap-4 overflow-x-auto pb-1">
            {active.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onAgent(a)} className="flex w-16 flex-col items-center gap-1.5">
                  <Avatar name={a.name} status="online" />
                  <span className="w-full truncate text-center text-[12px] font-semibold">{a.name.replace(/^(Agent|CardChat)\s+/i, "")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Chat filters">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
        <Chip active={filter === "unread"} onClick={() => setFilter("unread")}>Unread{unread ? ` · ${unread}` : ""}</Chip>
        <Chip active={filter === "trades"} onClick={() => setFilter("trades")}>Trades</Chip>
        <Chip active={filter === "support"} onClick={() => setFilter("support")}>Support</Chip>
      </div>
      <ul className="divide-y" aria-label="Conversations">
        {shown.length === 0 && <li className="py-10 text-center text-[14px] text-muted-foreground">No chats match.</li>}
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpen(c.id)} className="flex w-full items-center gap-3 py-3.5 text-left">
              <Avatar name={c.name} status={active.some((a) => a.name === c.name) ? "online" : undefined} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[16px] font-semibold leading-6">{c.name}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{formatDateTime(c.time)}</span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className={cn("min-w-0 flex-1 truncate text-[14px] leading-5", c.unread ? "text-foreground" : "text-muted-foreground")}>{c.lastMsg}</span>
                  {c.unread > 0 && (
                    <span aria-label={`${c.unread} unread`} className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[12px] font-bold text-primary-foreground">{c.unread}</span>
                  )}
                </span>
                {c.hasOrder && <span className="mt-1.5 inline-flex h-6 items-center rounded-full bg-warning/15 px-2.5 text-[11px] font-bold text-warning-foreground dark:text-warning">Active order</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Agents ──
export function AgentsV2({ agents, onOpen, onChat, onUnblock }: {
  agents: V2Agent[]; onOpen: (agent: V2Agent) => void; onChat: (agent: V2Agent) => void; onUnblock: (agent: V2Agent) => void;
}) {
  const [query, setQuery] = useParam("q");
  const [tier, setTier] = useParam("status", "all");
  const online = agents.filter((a) => a.tier === "online" && !a.blocked).length;
  const shown = agents.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()) && (tier === "all" || a.tier === tier));
  return (
    <div className="space-y-4 px-5 pb-8 pt-5">
      <div>
        <h1 className="text-[28px] font-bold leading-9 tracking-tight">Agents</h1>
        <p className="text-[12px] text-muted-foreground">Chat with a verified agent to start a trade</p>
      </div>
      <SearchBar label="Filter by agent name" value={query} onChange={setQuery} />
      <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Availability filter">
        <Chip active={tier === "all"} onClick={() => setTier("all")}>All</Chip>
        {(Object.keys(TIER_LABEL) as AgentTier[]).map((t) => (
          <Chip key={t} active={tier === t} onClick={() => setTier(t)}>{TIER_LABEL[t].badge}</Chip>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-[18px] bg-primary/10 px-3.5 py-3" role="status">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><Bell className="h-[18px] w-[18px]" /></span>
        <span>
          <span className="block text-[14px] font-semibold">{online} {online === 1 ? "agent" : "agents"} online now</span>
          <span className="block text-[12px] text-muted-foreground">Pick Instant reply for the fastest trade</span>
        </span>
      </div>
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Support agents</h2>
        <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-card px-2 text-[12px] font-bold text-muted-foreground">{shown.length}</span>
      </div>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-muted-foreground">No agents match your search</p>
      ) : (
        <ul className="overflow-hidden rounded-[20px] border bg-card [&>*+*]:border-t" aria-label="Agent list">
          {shown.map((a) => {
            const dimmed = a.blocked || a.tier === "saturated";
            const label = TIER_LABEL[a.tier];
            return (
              <li key={a.id} className="flex items-center gap-3 px-3.5 py-3.5">
                <button type="button" onClick={() => onOpen(a)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <Avatar name={a.name} size={36} status={a.blocked ? undefined : a.tier} dimmed={dimmed} />
                  <span className={cn("min-w-0 flex-1", dimmed && "opacity-60")}>
                    <span className="block truncate text-[14px] font-semibold leading-5">{a.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {a.blocked ? (
                        <span className="flex items-center gap-1 text-[12px] text-destructive"><ShieldBan className="h-3.5 w-3.5" /> Blocked by you</span>
                      ) : (
                        <>
                          <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium", label.badgeClass)}>{label.badge}</span>
                          <span className="text-[12px] text-muted-foreground">{label.note}</span>
                        </>
                      )}
                    </span>
                  </span>
                </button>
                {a.blocked ? (
                  <button type="button" onClick={() => onUnblock(a)} className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-primary/10 px-3 text-[12px] font-bold text-primary">
                    <ShieldCheck className="h-4 w-4" /> Unblock
                  </button>
                ) : (
                  <button type="button" aria-label={`Message ${a.name}`} onClick={() => onChat(a)} className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", dimmed ? "bg-secondary text-muted-foreground" : "bg-primary/10 text-primary")}>
                    <MessageSquareText className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Agent profile ──
const SPECIALTIES = [["iTunes", "bg-rose-500"], ["Amazon", "bg-amber-500"], ["Steam", "bg-slate-700"], ["Google Play", "bg-sky-600"]];
/** Sample levels until agent levels and rewards come from the admin panel. */
const SAMPLE_LEVEL: Record<number, { level: number; rank: string; rewards: number; progress: number }> = {
  1: { level: 5, rank: "Gold agent", rewards: 48, progress: 0.62 },
  2: { level: 4, rank: "Silver agent", rewards: 31, progress: 0.4 },
  3: { level: 3, rank: "Silver agent", rewards: 17, progress: 0.75 },
  4: { level: 4, rank: "Silver agent", rewards: 26, progress: 0.2 },
};

/** Sample 30-day processing averages until real order timing records exist; agents without one show "No data". */
const SAMPLE_PROCESSING: Record<number, { averageMs: number; orders: number }> = {
  1: { averageMs: 7.4 * MINUTE_MS, orders: 64 },
  2: { averageMs: 9.2 * MINUTE_MS, orders: 41 },
  3: { averageMs: 12.6 * MINUTE_MS, orders: 18 },
};

const SAMPLE_REVIEWS = [
  { alias: "K7M2Q9", rating: 5, text: "Clear communication and a smooth trade from start to finish." },
  { alias: "B4N8X2", rating: 4, text: "Helpful with my card questions. The process was easy to follow." },
  { alias: "T9R3W6", rating: 5, text: "Friendly support and regular updates throughout my trade." },
  { alias: "A6P1Z8", rating: 4, text: "A good experience overall. I appreciated the clear explanation of the rate." },
];

export function AgentProfileV2({ agent, official, blocked, onBack, onMessage, onToggleBlock }: {
  agent: V2Agent; official: boolean; blocked: boolean; onBack: () => void; onMessage: () => void; onToggleBlock: () => void;
}) {
  const label = TIER_LABEL[agent.tier];
  const stats = SAMPLE_LEVEL[agent.id] ?? SAMPLE_LEVEL[2];
  const availability = agent.tier === "online" ? "Now" : agent.tier === "busy" ? "Delayed" : "Busy";
  return (
    <div className={v2Page}>
      <div className="flex-1 overflow-y-auto">
        <div className="bg-gradient-to-b from-[#4b9e7b] to-[#0f876f] pb-7 text-center text-white">
          <div className="text-foreground"><V2TopBar onBack={onBack} right={
            <button type="button" aria-label={blocked ? "Unblock agent" : "Block agent"} title={blocked ? "Unblock agent" : "Block agent"} onClick={onToggleBlock} className={cn("flex h-11 w-11 items-center justify-center rounded-full border bg-card", blocked ? "text-primary" : "text-destructive")}>
              {blocked ? <ShieldCheck aria-hidden="true" className="h-5 w-5" /> : <ShieldBan aria-hidden="true" className="h-5 w-5" />}
            </button>
          } /></div>
          <span className="inline-flex rounded-full ring-4 ring-[#b2dcc8]/60"><Avatar name={agent.name} size={80} status={blocked ? undefined : agent.tier} /></span>
          <h1 className="mt-3.5 text-[24px] font-bold leading-8">{agent.name}</h1>
          <p className="mt-2 flex justify-center gap-2 text-[12px] font-bold text-[#255a44]">
            <span className="inline-flex h-6 items-center rounded-full bg-white/95 px-2.5">{official ? "Official support" : "Support agent"}</span>
            <span className="inline-flex h-6 items-center rounded-full bg-white/95 px-2.5">{blocked ? "Blocked" : label.badge}</span>
          </p>
        </div>
        <div className="space-y-6 px-6 py-6">
          <dl className="grid grid-cols-3 divide-x overflow-hidden rounded-[20px] border bg-card text-center">
            {([[BadgeCheck, `Lv ${stats.level}`, "Level"], [Clock, availability, "Availability"], [Star, "4.5/5", "Review points"]] as const).map(([Icon, value, name]) => (
              <div key={name} className="px-2 py-3.5">
                <dd className="flex items-center justify-center gap-1 text-[18px] font-semibold leading-6"><Icon className="h-4 w-4 text-primary" /> {value}</dd>
                <dt className="mt-1.5 text-[11px] font-medium text-muted-foreground">{name}</dt>
              </div>
            ))}
          </dl>
          <section aria-label="Average processing time" className="flex items-center gap-3 rounded-[20px] border bg-card px-4 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Clock className="h-5 w-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[13px] font-semibold">Average processing time</h2>
              <p className="text-[12px] text-muted-foreground">{SAMPLE_PROCESSING[agent.id] ? `Last 30 days · ${SAMPLE_PROCESSING[agent.id].orders} orders` : "Last 30 days"}</p>
            </div>
            <p className="text-[18px] font-semibold">{SAMPLE_PROCESSING[agent.id] ? formatDuration(SAMPLE_PROCESSING[agent.id].averageMs) : "No data"}</p>
          </section>
          <section aria-label="Agent level">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Agent level</h2>
            <p className="mt-2.5 text-[14px] font-semibold">Level {stats.level} · {stats.rank}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`Progress to level ${stats.level + 1}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(stats.progress * 100)}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${stats.progress * 100}%` }} />
            </div>
          </section>
          <section aria-label="Specialties">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Specialties</h2>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {SPECIALTIES.map(([name, colour]) => (
                <li key={name} className="flex h-[38px] items-center gap-2 rounded-full border bg-card pl-1.5 pr-3.5 text-[14px] font-bold">
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-white", colour)} aria-hidden="true">{name[0]}</span> {name}
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Customer reviews">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[14px] font-semibold">Customer reviews</h2>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Sample reviews</span>
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">4.5/5 · {SAMPLE_REVIEWS.length} reviews</p>
            <ul className="mt-3 divide-y overflow-hidden rounded-[20px] border bg-card">
              {SAMPLE_REVIEWS.map((review) => (
                <li key={review.alias} className="px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-semibold">{review.alias}</span>
                    <span aria-label={`${review.rating} out of 5 stars`} className="flex gap-0.5 text-primary">
                      {[1, 2, 3, 4, 5].map((star) => <Star key={star} aria-hidden="true" className={cn("h-3.5 w-3.5", star <= review.rating ? "fill-current" : "text-muted-foreground/30")} />)}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{review.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <button type="button" className={v2Primary} disabled={blocked} onClick={onMessage}><MessageSquareText className="h-5 w-5" /> Message</button>
      </div>
    </div>
  );
}
