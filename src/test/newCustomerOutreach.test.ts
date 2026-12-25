import { describe, expect, it } from "vitest";
import {
  DAY_MS, addCustomerReply, chatAccess, contactStatus, filterNewCustomers, isNewCustomer, neverChatted,
  outreachSummary, seedOutreach, sendOutreachMessage, threadFor, canReviewOutreach, type NewCustomer,
} from "@/lib/newCustomerOutreach";

const now = Date.UTC(2026, 11, 25, 8);
const customer = (extra: Partial<NewCustomer> = {}): NewCustomer => ({ alias: "AAAAAA", registeredAt: now - DAY_MS, channel: "app", completedTrades: 0, wroteFirst: false, ...extra });

describe("new customer outreach", () => {
  it("counts App customers registered within 7 days with no completed trade as new", () => {
    expect(isNewCustomer(customer(), now)).toBe(true);
    expect(isNewCustomer(customer({ registeredAt: now - 7 * DAY_MS }), now)).toBe(true);
    expect(isNewCustomer(customer({ registeredAt: now - 7 * DAY_MS - 1 }), now)).toBe(false);
    expect(isNewCustomer(customer({ completedTrades: 1 }), now)).toBe(false);
    expect(isNewCustomer(customer({ channel: "whatsapp" }), now)).toBe(false);
  });

  it("moves from Not contacted to Contacted to Customer replied only through the outreach conversation", () => {
    let state = seedOutreach(now);
    expect(contactStatus(threadFor(state, "N3W8QA"))).toBe("not_contacted");
    expect(addCustomerReply(state, "N3W8QA", "hello", now)).toBe(state);
    const sent = sendOutreachMessage(state, "N3W8QA", "Mike Agent", "  Welcome!  ", now);
    expect(sent.ok).toBe(true);
    state = sent.state;
    expect(contactStatus(threadFor(state, "N3W8QA"))).toBe("contacted");
    expect(threadFor(state, "N3W8QA")?.messages[0].text).toBe("Welcome!");
    expect(state.customers.find((c) => c.alias === "N3W8QA")?.assignedAgent).toBe("Mike Agent");
    state = addCustomerReply(state, "N3W8QA", "Hi", now + 1);
    expect(contactStatus(threadFor(state, "N3W8QA"))).toBe("customer_replied");
  });

  it("refuses a second agent's first contact and an empty message", () => {
    const state = sendOutreachMessage(seedOutreach(now), "N3W8QA", "Mike Agent", "Welcome", now).state;
    const second = sendOutreachMessage(state, "N3W8QA", "Joy Agent", "Hello", now + 1);
    expect(second).toMatchObject({ ok: false, error: "already_contacted", agent: "Mike Agent" });
    expect(threadFor(second.state, "N3W8QA")?.messages).toHaveLength(1);
    expect(sendOutreachMessage(state, "N3W8QA", "Mike Agent", "   ", now)).toMatchObject({ ok: false, error: "empty" });
  });

  it("shows Already contacted when another agent gets there first, and lets a failed send be retried", () => {
    const seed = seedOutreach(now);
    const raced = sendOutreachMessage(seed, "J9K4LM", "Mike Agent", "Welcome", now);
    expect(raced).toMatchObject({ ok: false, error: "already_contacted", agent: "Tunde Agent" });
    expect(threadFor(raced.state, "J9K4LM")?.agent).toBe("Tunde Agent");
    const failed = sendOutreachMessage(seed, "P6R2ZT", "Mike Agent", "Welcome", now);
    expect(failed).toMatchObject({ ok: false, error: "not_sent" });
    expect(threadFor(failed.state, "P6R2ZT")).toBeUndefined();
    const retry = sendOutreachMessage(failed.state, "P6R2ZT", "Mike Agent", "Welcome", now + 1);
    expect(retry.ok).toBe(true);
    expect(threadFor(retry.state, "P6R2ZT")?.messages).toHaveLength(1);
  });

  it("decides what each agent may do with a customer", () => {
    const state = seedOutreach(now);
    const get = (alias: string) => state.customers.find((c) => c.alias === alias)!;
    expect(chatAccess(get("N3W8QA"), threadFor(state, "N3W8QA"), "Mike Agent")).toBe("start");
    expect(chatAccess(get("V5C1XD"), threadFor(state, "V5C1XD"), "Mike Agent")).toBe("open");
    expect(chatAccess(get("G8H3BN"), threadFor(state, "G8H3BN"), "Mike Agent")).toBe("view");
    expect(chatAccess(get("L4M9SK"), undefined, "Mike Agent")).toBe("blocked");
    expect(chatAccess(get("L4M9SK"), undefined, "Joy Agent")).toBe("start");
    expect(chatAccess(customer({ assignedAgent: "Joy Agent" }), undefined, "Mike Agent")).toBe("assigned");
    expect(sendOutreachMessage(state, "L4M9SK", "Mike Agent", "Hi", now)).toMatchObject({ ok: false, error: "blocked" });
    expect(canReviewOutreach("team_lead")).toBe(true);
    expect(canReviewOutreach("agent")).toBe(false);
    expect(canReviewOutreach("finance")).toBe(false);
  });

  it("filters the New Customers list", () => {
    const state = seedOutreach(now);
    const all = filterNewCustomers(state, {}, now).map((c) => c.alias);
    expect(all).toEqual(["N3W8QA", "WIQTOW", "P6R2ZT", "J9K4LM", "V5C1XD", "G8H3BN", "Q2W7EY", "L4M9SK"]);
    expect(filterNewCustomers(state, { search: "n3w" }, now).map((c) => c.alias)).toEqual(["N3W8QA"]);
    expect(filterNewCustomers(state, { status: "contacted" }, now).map((c) => c.alias)).toEqual(["V5C1XD"]);
    expect(filterNewCustomers(state, { status: "customer_replied" }, now).map((c) => c.alias)).toEqual(["G8H3BN"]);
    const never = filterNewCustomers(state, { neverChatted: true }, now).map((c) => c.alias);
    expect(never).not.toContain("Q2W7EY");
    expect(never).not.toContain("V5C1XD");
    expect(neverChatted(state.customers[0], undefined)).toBe(true);
    expect(filterNewCustomers(state, { from: new Date(now - DAY_MS), to: new Date(now) }, now).map((c) => c.alias)).toEqual(["N3W8QA", "WIQTOW"]);
  });

  it("summarises coverage, reply rate and first trades after contact", () => {
    expect(outreachSummary(seedOutreach(now), now)).toEqual({ newCustomers: 8, contacted: 3, coverage: 25, replyRate: 67, conversion: 33 });
  });
});
