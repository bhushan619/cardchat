import { useSearchParams } from "react-router-dom";
import { Eraser, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/dateTime";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { ROLE_AGENT_NAME } from "@/lib/newCustomerOutreach";
import { useNow, useOrderTiming } from "@/lib/orderTiming";
import {
  CHANNEL_LABEL, filterRounds, formatSeconds, responseRounds, responseSummary, sampleResponseConversations,
  type ReplyChannel, type ResponseRound, type RoundResult,
} from "@/lib/responseTimes";

export const RESPONSE_PARAMS = ["rtChannel", "rtAgent", "rtResult", "rtFrom", "rtTo", "round"];
const CONVERSATIONS = sampleResponseConversations(Date.now());
const pill = "inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold";
const time = (value: string | null) => { const n = value ? Date.parse(value) : NaN; return Number.isNaN(n) ? undefined : n; };

function ResultBadge({ round }: { round: ResponseRound }) {
  if (round.open) return <span className={cn(pill, round.breached ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning")}>{round.breached ? "Overdue, unanswered" : "Waiting"}</span>;
  return <span className={cn(pill, round.breached ? "bg-destructive/10 text-destructive" : "bg-accent/15 text-accent")}>{round.breached ? "Breached" : "On time"}</span>;
}

/** Messages → Response Times: time to the first human reply in each round, per channel. */
export default function ResponseTimes({ defaultChannel }: { defaultChannel: ReplyChannel }) {
  const { role } = useAdminRole();
  const { settings } = useOrderTiming();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const set = (changes: Record<string, string | null>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    return next;
  }, { replace: true });

  if (role === "finance") return <p className="p-6 text-sm text-muted-foreground">Response times are available to Super Admins, Team Leads and agents.</p>;

  const raw = params.get("rtChannel");
  const channel: ReplyChannel = raw === "app" || raw === "whatsapp" ? raw : defaultChannel;
  const target = channel === "app" ? settings.rules.appReplySeconds : settings.rules.whatsappReplySeconds;
  const me = ROLE_AGENT_NAME[role] ?? "";
  const own = role === "agent";
  const allRounds = CONVERSATIONS.filter((c) => c.channel === channel).flatMap((c) => responseRounds(c, target, now)).filter((r) => !own || r.agent === me);
  const agents = [...new Set(allRounds.map((r) => r.agent))];
  const rounds = filterRounds(allRounds, {
    q: params.get("q") ?? "", agent: params.get("rtAgent") ?? "all", result: (params.get("rtResult") ?? "all") as RoundResult,
    from: time(params.get("rtFrom")), to: time(params.get("rtTo")),
  }).sort((a, b) => b.startedAt - a.startedAt);
  const summary = responseSummary(rounds);
  const review = allRounds.find((r) => r.id === params.get("round"));
  const conversation = review ? CONVERSATIONS.find((c) => c.id === review.conversationId) : undefined;
  const date = (key: string) => { const t = time(params.get(key)); return t == null ? undefined : new Date(t); };
  const cards = [
    { label: "Target", value: `${target} sec`, note: `First human reply on ${CHANNEL_LABEL[channel]}` },
    { label: "Avg reply", value: summary.averageMs == null ? "No data" : formatSeconds(summary.averageMs), note: `${summary.answered} answered round${summary.answered === 1 ? "" : "s"}` },
    { label: "Breaches", value: summary.breaches, note: `of ${summary.rounds} round${summary.rounds === 1 ? "" : "s"}` },
    { label: "Overdue-open", value: summary.overdueOpen, note: "Past target and still unanswered" },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold">Agent Response Times</h2>
          <p className="text-xs text-muted-foreground">{own ? `Your conversations only (${me}).` : "Time to the first human reply in each round."} Dates filter on when the round started.</p>
        </div>
        <div role="tablist" aria-label="Channel" className="flex rounded-lg border p-0.5">
          {(["app", "whatsapp"] as ReplyChannel[]).map((c) => (
            <button key={c} type="button" role="tab" aria-selected={channel === c} onClick={() => set({ rtChannel: c, rtAgent: null, round: null })}
              className={cn("h-8 rounded-md px-4 text-xs font-semibold", channel === c ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{CHANNEL_LABEL[c]}</button>
          ))}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="font-heading text-2xl font-bold" data-testid={`rt-${c.label.toLowerCase().replace(/ /g, "-")}`}>{c.value}</p>
            <p className="text-[11px] text-muted-foreground">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search response times" placeholder="Search by customer or conversation..." className="pl-10" value={params.get("q") ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {!own && (
          <Select value={params.get("rtAgent") ?? "all"} onValueChange={(v) => set({ rtAgent: v === "all" ? null : v })}>
            <SelectTrigger className="w-40" aria-label="Filter by agent"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All agents</SelectItem>
              {agents.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={params.get("rtResult") ?? "all"} onValueChange={(v) => set({ rtResult: v === "all" ? null : v })}>
          <SelectTrigger className="w-44" aria-label="Filter by result"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All results</SelectItem>
            <SelectItem value="on_time">On time</SelectItem>
            <SelectItem value="breached">Breached</SelectItem>
            <SelectItem value="open">Unanswered</SelectItem>
          </SelectContent>
        </Select>
        <DateTimePicker value={date("rtFrom")} onChange={(d) => set({ rtFrom: d ? d.toISOString() : null })} placeholder="Round from" />
        <DateTimePicker value={date("rtTo")} onChange={(d) => set({ rtTo: d ? d.toISOString() : null })} placeholder="Round to" />
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => set({ q: null, rtAgent: null, rtResult: null, rtFrom: null, rtTo: null })}><Eraser className="h-4 w-4" />Clear</Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {["Customer / Round", "Agent", "Round started", "Messages", "First reply", "Replied by", "Result"].map((h) => <TableHead key={h} className="whitespace-nowrap text-xs font-semibold">{h}</TableHead>)}
              <TableHead className="text-right text-xs font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rounds.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-xs text-muted-foreground">No rounds match these filters.</TableCell></TableRow>}
            {rounds.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap">
                  <p className="font-mono text-sm font-semibold">{r.customer}</p>
                  <p className="text-[11px] text-muted-foreground">{r.id}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{r.agent}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(r.startedAt)}</TableCell>
                <TableCell className="text-xs">{r.customerMessages}</TableCell>
                <TableCell className={cn("whitespace-nowrap text-xs tabular-nums", r.breached && "font-semibold text-destructive")}>{r.open ? `Waiting ${formatSeconds(r.waitMs)}` : formatSeconds(r.waitMs)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{r.repliedBy ?? "—"}</TableCell>
                <TableCell><ResultBadge round={r} /></TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => set({ round: r.id })} aria-label={`Review ${r.id}`}>Review</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Prototype: sample conversations measured against the current targets. Unanswered rounds are not included in the average.</p>

      <Dialog open={!!review} onOpenChange={(open) => !open && set({ round: null })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review round {review?.id}</DialogTitle>
            <DialogDescription>
              {review ? `${CHANNEL_LABEL[review.channel]} · ${review.customer} · ${review.agent} · target ${review.targetSeconds} sec · ${review.open ? `waiting ${formatSeconds(review.waitMs)}` : `replied in ${formatSeconds(review.waitMs)}`}` : ""}
            </DialogDescription>
          </DialogHeader>
          <ul aria-label="Conversation" className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
            {conversation && [...conversation.events].sort((a, b) => a.at - b.at).map((e, i) => {
              const inRound = review && e.at >= review.startedAt && (review.repliedAt == null || e.at <= review.repliedAt);
              if (e.from === "system") return <li key={i} className="text-center text-[11px] text-muted-foreground">Automatic message · {formatDateTime(e.at)} — {e.text}</li>;
              return (
                <li key={i} className={cn("flex flex-col", e.from === "agent" ? "items-end" : "items-start", !inRound && "opacity-50")}>
                  <span className="mb-0.5 text-[10px] text-muted-foreground">{e.from === "agent" ? e.by ?? conversation.agent : conversation.customer} · {formatDateTime(e.at)}</span>
                  <p className={cn("max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm", e.from === "agent" ? "bg-primary text-primary-foreground" : "bg-muted")}>{e.text}</p>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
