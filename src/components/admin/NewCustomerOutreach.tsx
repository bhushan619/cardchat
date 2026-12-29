import { useState } from "react";
import FavoriteCardsPanel from "@/components/admin/FavoriteCardsPanel";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Ban, Eraser, MessageSquarePlus, RotateCcw, Search, Send, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/dateTime";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import ResponseTimes, { RESPONSE_PARAMS } from "@/components/admin/ResponseTimes";
import type { ReplyChannel } from "@/lib/responseTimes";
import { loadTemplates, resolveTemplateVariables } from "@/lib/quickReplies";
import {
  CONTACT_STATUS_LABEL, MAX_MESSAGE_LENGTH, NEW_CUSTOMER_DAYS, ROLE_AGENT_NAME, addCustomerReply, canReviewOutreach, chatAccess, contactStatus,
  filterNewCustomers, firstContactAt, getOutreachState, lastContactAt, outreachSummary, saveOutreachState, sendOutreachMessage, threadFor, useOutreachState,
  type ContactStatus, type NewCustomer, type OutreachRole, type OutreachThread,
} from "@/lib/newCustomerOutreach";

export type OutreachView = "new-customers" | "contact-history" | "response-times";

/** Reads the Messages section from the URL; null means the regular conversations. */
export function useOutreachView(): OutreachView | null {
  const [params] = useSearchParams();
  const view = params.get("view");
  return view === "new-customers" || view === "contact-history" || view === "response-times" ? view : null;
}

function useUrlState() {
  const [params, setParams] = useSearchParams();
  const set = (changes: Record<string, string | null>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    return next;
  });
  return [params, set] as const;
}

const OUTREACH_PARAMS = ["customer", "review", "profile", "q", "regFrom", "regTo", "contact", "never", ...RESPONSE_PARAMS];

/** Section tabs of a Messages screen. The WhatsApp screen has no new-customer outreach. */
export function OutreachTabs({ channel = "app" }: { channel?: ReplyChannel } = {}) {
  const { role } = useAdminRole();
  const [params, set] = useUrlState();
  const view = params.get("view");
  const tabs: { id: string | null; label: string }[] = [{ id: null, label: "Conversations" }];
  if (channel === "app") tabs.push({ id: "new-customers", label: "New Customers" });
  if (channel === "app" && canReviewOutreach(role as OutreachRole)) tabs.push({ id: "contact-history", label: "Contact History" });
  if (role !== "finance") tabs.push({ id: "response-times", label: "Response Times" });
  const active = tabs.some((t) => t.id === view) ? view : null;
  return (
    <div role="tablist" aria-label="Messages sections" className="flex h-12 shrink-0 items-center gap-1 overflow-x-auto border-b px-3">
      {tabs.map((t) => (
        <button
          key={t.label} type="button" role="tab" aria-selected={active === t.id}
          onClick={() => set({ view: t.id, ...Object.fromEntries(OUTREACH_PARAMS.map((p) => [p, null])) })}
          className={cn("h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors", active === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<ContactStatus, string> = {
  not_contacted: "bg-muted text-muted-foreground",
  contacted: "bg-warning/15 text-warning",
  customer_replied: "bg-accent/15 text-accent",
};
function StatusBadge({ status }: { status: ContactStatus }) {
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold", STATUS_STYLE[status])}>{CONTACT_STATUS_LABEL[status]}</span>;
}

function PrototypeNote() {
  return <p className="text-[11px] text-muted-foreground">Prototype: sample customers only. No real message is delivered, and duplicate-send protection is simulated.</p>;
}

function Messages({ thread, emptyText }: { thread?: OutreachThread; emptyText: string }) {
  if (!thread?.messages.length) return <p className="py-10 text-center text-xs text-muted-foreground">{emptyText}</p>;
  return (
    <ul aria-label="Conversation" className="space-y-3">
      {thread.messages.map((m) => (
        <li key={m.id} className={cn("flex flex-col", m.from === "agent" ? "items-end" : "items-start")}>
          <span className="mb-0.5 text-[10px] text-muted-foreground">{m.from === "agent" ? thread.agent : thread.alias} · {formatDateTime(m.at)}</span>
          <p className={cn("max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm", m.from === "agent" ? "bg-primary text-primary-foreground" : "bg-muted")}>{m.text}</p>
        </li>
      ))}
    </ul>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-3 text-xs"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{children}</dd></div>;
}

/** The outreach customer opened in the Conversations tab, with the signed-in agent and ways to leave it. */
export function useOutreachConversation(enabled = true) {
  const { role } = useAdminRole();
  const state = useOutreachState();
  const [params, set] = useUrlState();
  const agent = ROLE_AGENT_NAME[role as OutreachRole] ?? ROLE_AGENT_NAME.agent;
  const alias = enabled && !params.get("view") ? params.get("customer") : null;
  const customer = alias ? state.customers.find((c) => c.alias === alias) : undefined;
  return {
    agent, customer,
    thread: customer ? threadFor(state, customer.alias) : undefined,
    /** Outreach conversations this agent owns, plus the one that is open, newest contact first. */
    rows: state.threads
      .filter((t) => t.agent === agent || t.alias === customer?.alias)
      .sort((a, b) => lastContactAt(b) - lastContactAt(a))
      .map((t) => t.alias)
      .concat(customer && !threadFor(state, customer.alias) ? [customer.alias] : []),
    open: (next: string) => set({ view: null, customer: next }),
    close: () => set({ customer: null }),
    back: () => set({ view: "new-customers", customer: null }),
  };
}

/** New-customer rows at the top of the Conversations list. */
export function OutreachConversationRows({ rows, activeAlias, onOpen }: { rows: string[]; activeAlias?: string; onOpen: (alias: string) => void }) {
  const state = useOutreachState();
  if (rows.length === 0) return null;
  const ordered = activeAlias && rows.includes(activeAlias) ? [activeAlias, ...rows.filter((a) => a !== activeAlias)] : rows;
  return (
    <div aria-label="New customer conversations">
      {ordered.map((alias) => {
        const thread = threadFor(state, alias);
        const last = thread?.messages[thread.messages.length - 1];
        return (
          <button
            key={alias} type="button" onClick={() => onOpen(alias)} aria-label={`New customer conversation ${alias}`} aria-current={alias === activeAlias ? "true" : undefined}
            className={cn("w-full border-b p-3 text-left transition-colors hover:bg-muted/50", alias === activeAlias && "border-l-2 border-l-accent bg-accent/5 ring-1 ring-inset ring-ring")}
          >
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{alias.slice(-2)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-semibold">{alias}</span>
                  <Badge variant="outline" className="px-1.5 py-0 text-[10px]">New customer</Badge>
                </div>
                <p className="truncate text-[11px] text-muted-foreground">{last ? last.text : "No messages yet"}</p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function OutreachChatWindow({ customer, thread, agent, onBack }: { customer: NewCustomer; thread?: OutreachThread; agent: string; onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<{ kind: "already" | "failed" | "blocked"; text: string; retry?: string } | null>(null);
  const access = chatAccess(customer, thread, agent);
  const canSend = access === "start" || access === "open";
  const status = contactStatus(thread);
  const greetings = loadTemplates().filter((t) => t.category === "greeting").slice(0, 3);

  const send = (text: string) => {
    const result = sendOutreachMessage(getOutreachState(), customer.alias, agent, text, Date.now());
    if (result.state !== getOutreachState()) saveOutreachState(result.state);
    if (result.ok === true) { setDraft(""); setNotice(null); return; }
    if (result.error === "already_contacted") setNotice({ kind: "already", text: `${result.agent} has already contacted this customer. Your message was not sent.` });
    else if (result.error === "not_sent") setNotice({ kind: "failed", text: "Your message could not be delivered. Check your connection and try again.", retry: text });
    else if (result.error === "blocked" || result.error === "assigned") setNotice({ kind: "blocked", text: "You can't start a chat with this customer." });
    else if (result.error === "too_long") setNotice({ kind: "blocked", text: `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.` });
  };

  const readOnlyReason =
    access === "view" ? `Read only — this customer was contacted by ${thread?.agent}.`
    : access === "blocked" ? "This customer has blocked you, so a chat can't be started."
    : access === "assigned" ? `This customer is assigned to ${customer.assignedAgent}.`
    : null;

  return (
      <section aria-label="Outreach chat" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onBack} aria-label="Back to New Customers"><ArrowLeft className="h-4 w-4" /></Button>
          <span className="font-mono text-sm font-semibold">{customer.alias}</span>
          <Badge variant="outline" className="text-[10px]">App</Badge>
          <StatusBadge status={status} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <Messages thread={thread} emptyText="No messages yet. Your first message starts the conversation and makes you this customer's agent." />
        </div>
        {notice && (
          <div role="alert" className={cn("mx-3 mb-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs", notice.kind === "failed" ? "border-destructive/40 bg-destructive/10" : "border-warning/40 bg-warning/10")}>
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{notice.kind === "already" ? "Already contacted" : notice.kind === "failed" ? "Message not sent" : "Chat unavailable"}</p>
              <p className="text-muted-foreground">{notice.text}</p>
            </div>
            {notice.retry && <Button size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => send(notice.retry!)}><RotateCcw className="h-3 w-3" />Retry</Button>}
          </div>
        )}
        {canSend ? (
          <form className="shrink-0 space-y-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
            {greetings.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Quick replies">
                {greetings.map((t) => (
                  <button key={t.id} type="button" onClick={() => setDraft(resolveTemplateVariables(t.message, { alias: customer.alias, agentName: agent }))} className="h-7 rounded-full border px-2.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{t.name}</button>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2">
              <Textarea aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_MESSAGE_LENGTH} rows={2} placeholder={thread ? "Type a message" : "Write your first message to this customer"} className="min-h-[56px] resize-none text-sm" />
              <Button type="submit" disabled={!draft.trim()} className="h-10 gap-1.5"><Send className="h-4 w-4" />Send</Button>
            </div>
          </form>
        ) : (
          <p className="shrink-0 border-t bg-muted/40 px-4 py-3 text-xs text-muted-foreground">{readOnlyReason}</p>
        )}
      </section>
  );
}

export function OutreachCustomerPanel({ customer, thread }: { customer: NewCustomer; thread?: OutreachThread }) {
  const status = contactStatus(thread);
  return (
      <aside aria-label="Customer Info" className="h-full w-full space-y-4 overflow-y-auto p-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer Info</h3>
          <dl className="mt-2 space-y-1.5">
            <InfoRow label="Customer ID"><span className="font-mono">{customer.alias}</span></InfoRow>
            <InfoRow label="Registered">{formatDateTime(customer.registeredAt)}</InfoRow>
            <InfoRow label="Channel">App</InfoRow>
            <InfoRow label="Completed trades">{customer.completedTrades}</InfoRow>
          </dl>
        </div>
        <div className="rounded-lg border bg-muted/30 p-3">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold"><MessageSquarePlus className="h-3.5 w-3.5" />New customer outreach</h3>
          <dl className="mt-2 space-y-1.5">
            <InfoRow label="Contact status"><StatusBadge status={status} /></InfoRow>
            <InfoRow label="Agent">{thread?.agent ?? "—"}</InfoRow>
            <InfoRow label="First contact">{thread ? formatDateTime(firstContactAt(thread)) : "—"}</InfoRow>
            <InfoRow label="Last contact">{thread ? formatDateTime(lastContactAt(thread)) : "—"}</InfoRow>
            <InfoRow label="Conversation">{thread?.conversationId ?? "—"}</InfoRow>
          </dl>
        </div>
        <FavoriteCardsPanel key={customer.alias} alias={customer.alias} />
        {thread && (
          <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => saveOutreachState(addCustomerReply(getOutreachState(), customer.alias, "Hi, thanks for reaching out! What is today's rate?", Date.now()))}>
            Simulate customer reply
          </Button>
        )}
        <PrototypeNote />
      </aside>
  );
}

function ProfileDialog({ customer, thread, onClose }: { customer?: NewCustomer; thread?: OutreachThread; onClose: () => void }) {
  return (
    <Dialog open={!!customer} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Customer profile</DialogTitle>
          <DialogDescription>Registration details for this new customer.</DialogDescription>
        </DialogHeader>
        {customer && (
          <dl className="space-y-2">
            <InfoRow label="Customer ID"><span className="font-mono">{customer.alias}</span></InfoRow>
            <InfoRow label="Registered">{formatDateTime(customer.registeredAt)}</InfoRow>
            <InfoRow label="Channel">App</InfoRow>
            <InfoRow label="Completed trades">{customer.completedTrades}</InfoRow>
            <InfoRow label="Chatted before">{customer.wroteFirst ? "Yes" : "No"}</InfoRow>
            <InfoRow label="Assigned agent">{customer.assignedAgent ?? "Unassigned"}</InfoRow>
            <InfoRow label="Contact status"><StatusBadge status={contactStatus(thread)} /></InfoRow>
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NewCustomersTable({ agent }: { agent: string }) {
  const state = useOutreachState();
  const [params, set] = useUrlState();
  const date = (key: string) => { const v = params.get(key); const d = v ? new Date(v) : undefined; return d && !Number.isNaN(d.getTime()) ? d : undefined; };
  const status = (params.get("contact") ?? "all") as ContactStatus | "all";
  const never = params.get("never") === "1";
  const rows = filterNewCustomers(state, { search: params.get("q") ?? "", from: date("regFrom"), to: date("regTo"), status, neverChatted: never }, Date.now());
  const profile = state.customers.find((c) => c.alias === params.get("profile"));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold">New Customers</h2>
        <p className="text-xs text-muted-foreground">App customers registered in the last {NEW_CUSTOMER_DAYS} days with no completed trade. Start the first chat to welcome them.</p>
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search customer ID" placeholder="Search customer ID" className="pl-8" value={params.get("q") ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {([["Registered — From", "regFrom"], ["Registered — To", "regTo"]] as const).map(([label, key]) => (
          <div key={key} className="space-y-1">
            <label className="block text-xs text-muted-foreground">{label}</label>
            <DateTimePicker value={date(key)} onChange={(value) => set({ [key]: value ? value.toISOString() : null })} placeholder={label} />
          </div>
        ))}
        <Select value={status} onValueChange={(value) => set({ contact: value === "all" ? null : value })}>
          <SelectTrigger className="w-44" aria-label="Contact status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All contact statuses</SelectItem>
            {(Object.keys(CONTACT_STATUS_LABEL) as ContactStatus[]).map((s) => <SelectItem key={s} value={s}>{CONTACT_STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex h-10 items-center gap-2">
          <Switch id="never-chatted" checked={never} onCheckedChange={(on) => set({ never: on ? "1" : null })} />
          <Label htmlFor="never-chatted" className="text-xs">Never chatted</Label>
        </div>
        <Button variant="outline" size="sm" onClick={() => set({ q: null, regFrom: null, regTo: null, contact: null, never: null })}><Eraser className="mr-1.5 h-3.5 w-3.5" />Clear</Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs font-semibold">Customer ID</TableHead>
              <TableHead className="text-xs font-semibold">Registered</TableHead>
              <TableHead className="text-xs font-semibold">Contact status</TableHead>
              <TableHead className="text-xs font-semibold">Last contact</TableHead>
              <TableHead className="text-xs font-semibold">Agent</TableHead>
              <TableHead className="text-right text-xs font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-xs text-muted-foreground">No new customers match these filters.</TableCell></TableRow>}
            {rows.map((c) => {
              const thread = threadFor(state, c.alias);
              const access = chatAccess(c, thread, agent);
              return (
                <TableRow key={c.alias}>
                  <TableCell className="font-mono text-sm font-semibold">{c.alias}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(c.registeredAt)}</TableCell>
                  <TableCell><StatusBadge status={contactStatus(thread)} /></TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{thread ? formatDateTime(lastContactAt(thread)) : "—"}</TableCell>
                  <TableCell className="text-xs">{thread?.agent ?? c.assignedAgent ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={() => set({ profile: c.alias })} aria-label={`View profile ${c.alias}`}><UserRound className="h-3.5 w-3.5" />View profile</Button>
                      {access === "start" && <Button size="sm" className="h-8 text-xs" onClick={() => set({ view: null, customer: c.alias })} aria-label={`Start chat ${c.alias}`}>Start chat</Button>}
                      {access === "open" && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => set({ view: null, customer: c.alias })} aria-label={`Open chat ${c.alias}`}>Open chat</Button>}
                      {access === "view" && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => set({ view: null, customer: c.alias })} aria-label={`View chat ${c.alias}`}>View chat</Button>}
                      {access === "blocked" && <span className="inline-flex h-8 items-center gap-1 px-2 text-[11px] text-muted-foreground"><Ban className="h-3 w-3" />Blocked you</span>}
                      {access === "assigned" && <span className="inline-flex h-8 items-center px-2 text-[11px] text-muted-foreground">Assigned</span>}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{rows.length} customer{rows.length === 1 ? "" : "s"}</p>
        <PrototypeNote />
      </div>
      <ProfileDialog customer={profile} thread={profile ? threadFor(state, profile.alias) : undefined} onClose={() => set({ profile: null })} />
    </div>
  );
}

function ContactHistory() {
  const state = useOutreachState();
  const [params, set] = useUrlState();
  const summary = outreachSummary(state, Date.now());
  const threads = [...state.threads].sort((a, b) => firstContactAt(b) - firstContactAt(a));
  const review = state.threads.find((t) => t.alias === params.get("review"));
  const cards = [
    { label: "Coverage", value: `${summary.coverage}%`, note: `of ${summary.newCustomers} new customers contacted` },
    { label: "Reply rate", value: `${summary.replyRate}%`, note: `of ${summary.contacted} contacted customers replied` },
    { label: "First trade within 7 days", value: `${summary.conversion}%`, note: "of contacted customers traded after contact" },
  ];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold">New Customer Outreach — Contact History</h2>
        <p className="text-xs text-muted-foreground">Every first contact made by agents. Read only.</p>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="font-heading text-2xl font-bold">{c.value}</p>
            <p className="text-[11px] text-muted-foreground">{c.note}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {["Customer ID", "Agent", "First contact", "Last contact", "Contact status", "Messages"].map((h) => <TableHead key={h} className="text-xs font-semibold">{h}</TableHead>)}
              <TableHead className="text-right text-xs font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {threads.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-xs text-muted-foreground">No customer has been contacted yet.</TableCell></TableRow>}
            {threads.map((t) => (
              <TableRow key={t.alias}>
                <TableCell className="font-mono text-sm font-semibold">{t.alias}</TableCell>
                <TableCell className="text-xs">{t.agent}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(firstContactAt(t))}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(lastContactAt(t))}</TableCell>
                <TableCell><StatusBadge status={contactStatus(t)} /></TableCell>
                <TableCell className="text-xs">{t.messages.length}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => set({ review: t.alias })} aria-label={`Review ${t.alias}`}>Review</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3"><PrototypeNote /></div>
      <Dialog open={!!review} onOpenChange={(open) => !open && set({ review: null })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review conversation {review?.alias}</DialogTitle>
            <DialogDescription>{review ? `${review.agent} · ${CONTACT_STATUS_LABEL[contactStatus(review)]} · ${review.conversationId}` : ""}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-1"><Messages thread={review} emptyText="No messages." /></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function NewCustomerOutreach({ view, channel = "app" }: { view: OutreachView; channel?: ReplyChannel }) {
  const { role } = useAdminRole();
  const state = useOutreachState();
  const agent = ROLE_AGENT_NAME[role as OutreachRole] ?? ROLE_AGENT_NAME.agent;
  if (view === "response-times") return <ResponseTimes defaultChannel={channel} />;
  if (view === "contact-history") {
    return canReviewOutreach(role as OutreachRole)
      ? <ContactHistory />
      : <p className="p-6 text-sm text-muted-foreground">Contact history is available to Super Admins and Team Leads.</p>;
  }
  return <NewCustomersTable agent={agent} />;
}
