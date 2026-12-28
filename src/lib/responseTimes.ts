// Agent first-reply times per conversation round, for the admin Response Times report.
// Prototype only: sample conversations, measured against the current first-reply targets.
import { MINUTE_MS } from "@/lib/orderTiming";

export type ReplyChannel = "app" | "whatsapp";
export const CHANNEL_LABEL: Record<ReplyChannel, string> = { app: "App", whatsapp: "WhatsApp" };

/** `system` covers automatic greetings and notices, which never start or end a round. */
export type ChatEvent = { at: number; from: "customer" | "agent" | "system"; by?: string; text: string };
export type ResponseConversation = { id: string; channel: ReplyChannel; customer: string; agent: string; events: ChatEvent[] };

export type ResponseRound = {
  id: string;
  conversationId: string;
  channel: ReplyChannel;
  customer: string;
  /** The agent who owned the conversation when the round started. */
  agent: string;
  startedAt: number;
  customerMessages: number;
  repliedAt?: number;
  repliedBy?: string;
  /** Time to the first human reply; for an open round, the time waited so far. */
  waitMs: number;
  targetSeconds: number;
  open: boolean;
  breached: boolean;
};

/**
 * A round starts with the first unanswered customer message; more customer messages join it;
 * the first human reply ends it. Agent messages with no waiting customer (such as new-customer
 * outreach) start nothing. Replying exactly at the target is on time.
 */
export function responseRounds(conversation: ResponseConversation, targetSeconds: number, now: number): ResponseRound[] {
  const rounds: ResponseRound[] = [];
  let current: ResponseRound | null = null;
  const events = [...conversation.events].sort((a, b) => a.at - b.at);
  for (const e of events) {
    if (e.from === "system") continue;
    if (e.from === "customer") {
      if (current) current.customerMessages += 1;
      else {
        current = {
          id: `${conversation.id}-${rounds.length + 1}`, conversationId: conversation.id, channel: conversation.channel, customer: conversation.customer,
          agent: conversation.agent, startedAt: e.at, customerMessages: 1, waitMs: 0, targetSeconds, open: true, breached: false,
        };
        rounds.push(current);
      }
    } else if (current) {
      current.repliedAt = e.at;
      current.repliedBy = e.by ?? conversation.agent;
      current.waitMs = e.at - current.startedAt;
      current.open = false;
      current.breached = current.waitMs > targetSeconds * 1000;
      current = null;
    }
  }
  if (current) {
    current.waitMs = Math.max(0, now - current.startedAt);
    current.breached = current.waitMs > targetSeconds * 1000;
  }
  return rounds;
}

/** Unanswered rounds are never counted as fast replies: the average covers answered rounds only. */
export function responseSummary(rounds: ResponseRound[]) {
  const answered = rounds.filter((r) => !r.open);
  return {
    rounds: rounds.length,
    answered: answered.length,
    averageMs: answered.length ? answered.reduce((sum, r) => sum + r.waitMs, 0) / answered.length : null,
    breaches: rounds.filter((r) => r.breached).length,
    overdueOpen: rounds.filter((r) => r.open && r.breached).length,
  };
}

export type RoundResult = "all" | "on_time" | "breached" | "open";
export type RoundFilters = { q?: string; agent?: string; result?: RoundResult; from?: number; to?: number };

/** Dates filter on when the round started. */
export function filterRounds(rounds: ResponseRound[], f: RoundFilters): ResponseRound[] {
  const q = f.q?.trim().toLowerCase();
  return rounds.filter((r) =>
    (!q || r.customer.toLowerCase().includes(q) || r.conversationId.toLowerCase().includes(q)) &&
    (!f.agent || f.agent === "all" || r.agent === f.agent) &&
    (!f.result || f.result === "all" || (f.result === "open" ? r.open : f.result === "breached" ? r.breached : !r.breached && !r.open)) &&
    (f.from == null || r.startedAt >= f.from) &&
    (f.to == null || r.startedAt <= f.to));
}

/** "24 sec", or "2 min 05 sec" from a minute up. */
export function formatSeconds(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} sec`;
}

export function sampleResponseConversations(now: number): ResponseConversation[] {
  const c = (id: string, channel: ReplyChannel, customer: string, agent: string, events: [ChatEvent["from"], number, string, string?][]): ResponseConversation => ({
    id, channel, customer, agent, events: events.map(([from, secondsAgo, text, by]) => ({ from, at: now - secondsAgo * 1000, text, by })),
  });
  const h = 3600;
  return [
    c("APP-2041", "app", "WIQTOW", "Mike Agent", [
      ["system", 5 * h, "Welcome to CardChat! An agent will be with you shortly."],
      ["customer", 5 * h - 20, "Hi, what's the rate for a $100 iTunes card?"],
      ["agent", 5 * h - 38, "Hi! iTunes US $100 Physical is paying well today. Shall I create the order?"],
      ["customer", 4 * h, "Yes please."],
      ["customer", 4 * h - 15, "Here are the card photos."],
      ["agent", 4 * h - 72, "Got them, thank you. Creating your order now."],
    ]),
    c("APP-2040", "app", "N3W8QA", "Joy Agent", [
      ["agent", 9 * h, "Welcome to CardChat! I'm Joy — message me whenever you're ready to trade."],
      ["customer", 8 * h, "Thanks! Do you take Steam cards?"],
      ["agent", 8 * h - 25, "Yes, Steam US and EU. Send the card value and I'll quote you."],
    ]),
    c("APP-2039", "app", "V5C1XD", "Mike Agent", [
      ["customer", 26 * h, "Is my order done?"],
      ["agent", 26 * h - 30, "Checking now — one moment."],
      ["customer", 25 * h, "Any update?"],
      ["agent", 25 * h - 140, "Yes, it's complete. Your points are in your wallet.", "Sarah Lead"],
    ]),
    c("APP-2038", "app", "G8H3BN", "Joy Agent", [
      ["customer", 240, "Hello, I need help with a withdrawal."],
      ["customer", 200, "Anyone there?"],
    ]),
    c("APP-2037", "app", "Q2W7EY", "Tunde Agent", [
      ["customer", 12, "Good morning!"],
    ]),
    c("WA-7714", "whatsapp", "+234 *** *** 4821", "Mike Agent", [
      ["customer", 3 * h, "Hello, I want to sell an Amazon card."],
      ["agent", 3 * h - 45, "Hello! Please send the card value and country."],
      ["customer", 2 * h, "$200 US."],
      ["agent", 2 * h - 95, "Thanks. Here is today's quote for Amazon US $200."],
    ]),
    c("WA-7713", "whatsapp", "+234 *** *** 1190", "Tunde Agent", [
      ["system", 30 * h, "Thanks for contacting CardChat. We reply within a minute."],
      ["customer", 30 * h - 5, "Rate for Razer Gold?"],
      ["agent", 30 * h - 58, "Razer Gold US E-Code is available today. How much do you have?"],
    ]),
    c("WA-7712", "whatsapp", "+234 *** *** 6603", "Joy Agent", [
      ["customer", 7 * MINUTE_MS / 1000, "Please I sent my card 10 minutes ago."],
    ]),
  ];
}
