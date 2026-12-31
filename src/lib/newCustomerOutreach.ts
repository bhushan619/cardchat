import { publishSessionKey, shareSessionKey } from "@/lib/sharedSession";
import { useEffect, useState } from "react";

/**
 * New customer outreach (prototype): agents open the first conversation with newly registered App customers.
 * Session-only sample data; nothing here delivers a real message. Real duplicate-send protection belongs to the server.
 */
export type OutreachRole = "super_admin" | "team_lead" | "agent" | "finance";
export type OutreachMessage = { id: string; from: "agent" | "customer"; text: string; at: number };
export type NewCustomer = {
  alias: string;
  registeredAt: number;
  channel: "app" | "whatsapp";
  completedTrades: number;
  firstTradeAt?: number;
  /** The customer already wrote to an agent themselves; the automatic introduction and sign-in help do not count. */
  wroteFirst: boolean;
  assignedAgent?: string;
  blockedAgents?: string[];
  /** Prototype only: the first send fails once so the "Message not sent" notice can be shown. */
  simulateSendFailure?: boolean;
  /** Prototype only: this agent makes first contact at the same moment, showing the "Already contacted" notice. */
  simulateRaceAgent?: string;
};
export type OutreachThread = { alias: string; agent: string; conversationId: string; messages: OutreachMessage[] };
export type OutreachState = { customers: NewCustomer[]; threads: OutreachThread[] };
export type ContactStatus = "not_contacted" | "contacted" | "customer_replied";
export type ChatAccess = "start" | "open" | "view" | "blocked" | "assigned";

export const DAY_MS = 86_400_000;
export const NEW_CUSTOMER_DAYS = 7;
export const MAX_MESSAGE_LENGTH = 1000;
export const OUTREACH_ME_ALIAS = "WIQTOW";
export const CONTACT_STATUS_LABEL: Record<ContactStatus, string> = {
  not_contacted: "Not contacted",
  contacted: "Contacted",
  customer_replied: "Customer replied",
};
export const ROLE_AGENT_NAME: Record<OutreachRole, string> = {
  super_admin: "Admin One",
  team_lead: "Sarah Lead",
  agent: "Mike Agent",
  finance: "Femi Finance",
};

/** New = App customer, registered within the last 7 days, with no completed trade. */
export function isNewCustomer(c: NewCustomer, now: number): boolean {
  const age = now - c.registeredAt;
  return c.channel === "app" && c.completedTrades === 0 && age >= 0 && age <= NEW_CUSTOMER_DAYS * DAY_MS;
}

export const threadFor = (state: OutreachState, alias: string) => state.threads.find((t) => t.alias === alias);

/** Only replies inside the outreach conversation, after the agent's first message, count as a reply. */
export function contactStatus(thread?: OutreachThread): ContactStatus {
  const first = thread?.messages.findIndex((m) => m.from === "agent") ?? -1;
  if (!thread || first < 0) return "not_contacted";
  return thread.messages.slice(first + 1).some((m) => m.from === "customer") ? "customer_replied" : "contacted";
}

export const neverChatted = (c: NewCustomer, thread?: OutreachThread) => !c.wroteFirst && !thread;
export const canReviewOutreach = (role: OutreachRole) => role === "super_admin" || role === "team_lead";
export const canUseOutreach = (role: OutreachRole) => role !== "finance";

/** What the signed-in agent may do with this customer's outreach conversation. */
export function chatAccess(c: NewCustomer, thread: OutreachThread | undefined, agent: string): ChatAccess {
  if (thread) return thread.agent === agent ? "open" : "view";
  if (c.blockedAgents?.includes(agent)) return "blocked";
  if (c.assignedAgent && c.assignedAgent !== agent) return "assigned";
  return "start";
}

export type OutreachFilters = { search?: string; from?: Date | string | null; to?: Date | string | null; status?: ContactStatus | "all"; neverChatted?: boolean };
const time = (v: Date | string | null | undefined) => (v ? new Date(v).getTime() : NaN);

export function filterNewCustomers(state: OutreachState, filters: OutreachFilters, now: number): NewCustomer[] {
  const q = (filters.search ?? "").trim().toLowerCase();
  const from = time(filters.from), to = time(filters.to);
  return state.customers
    .filter((c) => isNewCustomer(c, now))
    .filter((c) => {
      const thread = threadFor(state, c.alias);
      if (q && !c.alias.toLowerCase().includes(q)) return false;
      if (!Number.isNaN(from) && c.registeredAt < from) return false;
      if (!Number.isNaN(to) && c.registeredAt > to) return false;
      if (filters.status && filters.status !== "all" && contactStatus(thread) !== filters.status) return false;
      if (filters.neverChatted && !neverChatted(c, thread)) return false;
      return true;
    })
    .sort((a, b) => b.registeredAt - a.registeredAt);
}

export type SendResult =
  | { ok: true; state: OutreachState }
  | { ok: false; state: OutreachState; error: "empty" | "too_long" | "blocked" | "assigned" | "not_sent" }
  | { ok: false; state: OutreachState; error: "already_contacted"; agent: string };

const message = (from: OutreachMessage["from"], text: string, at: number): OutreachMessage => ({ id: `${from}-${at}-${Math.random().toString(36).slice(2, 7)}`, from, text, at });
const withThread = (state: OutreachState, thread: OutreachThread): OutreachState => ({
  customers: state.customers.map((c) => (c.alias === thread.alias ? { ...c, assignedAgent: c.assignedAgent ?? thread.agent, simulateRaceAgent: undefined } : c)),
  threads: [...state.threads.filter((t) => t.alias !== thread.alias), thread],
});

/** Sends an agent message. One customer has one first contact: a second agent is refused once a conversation exists. */
export function sendOutreachMessage(state: OutreachState, alias: string, agent: string, text: string, now: number): SendResult {
  const body = text.trim();
  const customer = state.customers.find((c) => c.alias === alias);
  if (!body || !customer) return { ok: false, state, error: "empty" };
  if (body.length > MAX_MESSAGE_LENGTH) return { ok: false, state, error: "too_long" };
  const thread = threadFor(state, alias);
  if (thread && thread.agent !== agent) return { ok: false, state, error: "already_contacted", agent: thread.agent };
  if (!thread) {
    const access = chatAccess(customer, undefined, agent);
    if (access === "blocked" || access === "assigned") return { ok: false, state, error: access };
    if (customer.simulateRaceAgent) {
      const other = customer.simulateRaceAgent;
      const raced = withThread(state, { alias, agent: other, conversationId: `OUT-${alias}`, messages: [message("agent", "Welcome to CardChat! Let me know when you are ready to sell a card.", now)] });
      return { ok: false, state: raced, error: "already_contacted", agent: other };
    }
  }
  if (customer.simulateSendFailure) {
    return { ok: false, error: "not_sent", state: { ...state, customers: state.customers.map((c) => (c.alias === alias ? { ...c, simulateSendFailure: false } : c)) } };
  }
  const base = thread ?? { alias, agent, conversationId: `OUT-${alias}`, messages: [] };
  return { ok: true, state: withThread(state, { ...base, messages: [...base.messages, message("agent", body, now)] }) };
}

/** A customer reply inside the outreach conversation; ignored when no agent has made contact. */
export function addCustomerReply(state: OutreachState, alias: string, text: string, now: number): OutreachState {
  const thread = threadFor(state, alias);
  const body = text.trim();
  if (!thread || !body) return state;
  return withThread(state, { ...thread, messages: [...thread.messages, message("customer", body.slice(0, MAX_MESSAGE_LENGTH), now)] });
}

export const firstContactAt = (t: OutreachThread) => t.messages.find((m) => m.from === "agent")?.at ?? 0;
export const lastContactAt = (t: OutreachThread) => [...t.messages].reverse().find((m) => m.from === "agent")?.at ?? 0;
/** Agent messages the customer has not answered yet. */
export function unansweredCount(t: OutreachThread): number {
  let n = 0;
  for (let i = t.messages.length - 1; i >= 0 && t.messages[i].from === "agent"; i--) n++;
  return n;
}

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Coverage of new customers, reply rate, and first trades within 7 days of first contact. */
export function outreachSummary(state: OutreachState, now: number) {
  const fresh = state.customers.filter((c) => isNewCustomer(c, now));
  const contactedFresh = fresh.filter((c) => contactStatus(threadFor(state, c.alias)) !== "not_contacted").length;
  const contacted = state.threads.filter((t) => contactStatus(t) !== "not_contacted");
  const replied = contacted.filter((t) => contactStatus(t) === "customer_replied").length;
  const converted = contacted.filter((t) => {
    const trade = state.customers.find((c) => c.alias === t.alias)?.firstTradeAt;
    const first = firstContactAt(t);
    return trade != null && trade >= first && trade - first <= NEW_CUSTOMER_DAYS * DAY_MS;
  }).length;
  return {
    newCustomers: fresh.length,
    contacted: contacted.length,
    coverage: percent(contactedFresh, fresh.length),
    replyRate: percent(replied, contacted.length),
    conversion: percent(converted, contacted.length),
  };
}

// ── Session-scoped prototype store ──
const KEY = "cardchat_new_customer_outreach";
const EVENT = "cardchat-new-customer-outreach";

export function seedOutreach(now: number): OutreachState {
  const h = 3_600_000;
  const c = (alias: string, hoursAgo: number, extra: Partial<NewCustomer> = {}): NewCustomer => ({ alias, registeredAt: now - hoursAgo * h, channel: "app", completedTrades: 0, wroteFirst: false, ...extra });
  const t = (alias: string, agent: string, messages: [OutreachMessage["from"], string, number][]): OutreachThread => ({
    alias, agent, conversationId: `OUT-${alias}`, messages: messages.map(([from, text, hoursAgo], i) => ({ id: `seed-${alias}-${i}`, from, text, at: now - hoursAgo * h })),
  });
  return {
    customers: [
      c("N3W8QA", 2),
      c(OUTREACH_ME_ALIAS, 16),
      c("P6R2ZT", 26, { simulateSendFailure: true }),
      c("J9K4LM", 50, { simulateRaceAgent: "Tunde Agent" }),
      c("V5C1XD", 70, { assignedAgent: "Mike Agent" }),
      c("G8H3BN", 96, { assignedAgent: "Joy Agent" }),
      c("Q2W7EY", 120, { wroteFirst: true }),
      c("L4M9SK", 140, { blockedAgents: ["Mike Agent"] }),
      c("Z1X6CV", 220, { assignedAgent: "Sarah Lead", completedTrades: 1, firstTradeAt: now - 150 * h }),
      c("F7D2GH", 60, { channel: "whatsapp" }),
      c("T3Y8UP", 48, { completedTrades: 1, firstTradeAt: now - 30 * h }),
    ],
    threads: [
      t("V5C1XD", "Mike Agent", [["agent", "Hi, welcome to CardChat! I'm Mike. Do you have a gift card you'd like to sell today?", 66]]),
      t("G8H3BN", "Joy Agent", [
        ["agent", "Welcome to CardChat! I'm Joy — I can give you today's best rate whenever you're ready.", 90],
        ["customer", "Thanks! What is the rate for a $100 Steam card?", 88],
        ["agent", "Steam US $100 is paying well today. Send the card when you're ready and I'll confirm the quote.", 87],
      ]),
      t("Z1X6CV", "Sarah Lead", [
        ["agent", "Welcome! I'm Sarah from CardChat. Need help with your first trade?", 200],
        ["customer", "Yes please, I have an Amazon card.", 198],
      ]),
    ],
  };
}

let memory: OutreachState | null = null;
export function getOutreachState(): OutreachState {
  if (memory) return memory;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as OutreachState;
      if (Array.isArray(s?.customers) && Array.isArray(s?.threads)) return (memory = s);
    }
  } catch { /* fall through to fresh sample data */ }
  const fresh = seedOutreach(Date.now());
  saveOutreachState(fresh, false);
  return fresh;
}
shareSessionKey(KEY, EVENT, () => { memory = null; });
/** `share` is false only when writing fresh sample data. */
export function saveOutreachState(state: OutreachState, share = true) {
  memory = state;
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); if (share) publishSessionKey(KEY); } catch { /* keep the current-tab copy */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}
export const resetOutreachState = () => saveOutreachState(seedOutreach(Date.now()));

export function useOutreachState(): OutreachState {
  const [state, setState] = useState(getOutreachState);
  useEffect(() => {
    const update = () => setState(getOutreachState());
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return state;
}
