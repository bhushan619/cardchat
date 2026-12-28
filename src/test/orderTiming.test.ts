import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMING_RULES as R, MINUTE_MS, agentProcessingAverage, applyRuleChange, compensationFor, filterProcessingRows, formatClock, formatDuration,
  orderTiming, processingRow, processingSummary, seedProcessingRecords, timingRulesError, type TimedOrder,
} from "@/lib/orderTiming";
import { responseRounds, responseSummary, type ResponseConversation } from "@/lib/responseTimes";

const min = (n: number) => n * MINUTE_MS;
const order = (tookMin: number, status: TimedOrder["status"] = "success"): TimedOrder => ({ createdAt: 0, endedAt: min(tookMin), status, targetMinutes: R.targetMinutes, tiers: R.tiers });

describe("delay compensation", () => {
  it("pays nothing under 5 minutes overdue and each level from its exact threshold", () => {
    expect(compensationFor(min(5) - 1, R.tiers)).toBe(0);
    expect(compensationFor(min(5), R.tiers)).toBe(200);
    expect(compensationFor(min(10) - 1, R.tiers)).toBe(200);
    expect(compensationFor(min(10), R.tiers)).toBe(400);
    expect(compensationFor(min(15), R.tiers)).toBe(600);
    expect(compensationFor(min(20), R.tiers)).toBe(1000);
    expect(compensationFor(min(90), R.tiers)).toBe(1000);
  });

  it("an order finished in 22 minutes against a 10-minute target is 12 minutes overdue and gets 400", () => {
    const t = orderTiming(order(22), min(500));
    expect(t.overdueMs).toBe(min(12));
    expect(t.compensation).toBe(400);
    expect(formatDuration(t.durationMs)).toBe("22 min");
  });

  it("finishing exactly at the deadline is on time", () => {
    const t = orderTiming(order(10), min(500));
    expect(t.overdue).toBe(false);
    expect(t.compensation).toBe(0);
  });

  it("failed and cancelled orders keep the overdue record but get no compensation", () => {
    for (const status of ["failed", "cancelled"] as const) {
      const t = orderTiming(order(27, status), min(500));
      expect(t.overdue).toBe(true);
      expect(t.compensation).toBe(0);
    }
  });

  it("a processing order counts down, then shows overdue without being compensated yet", () => {
    const live: TimedOrder = { createdAt: 0, status: "processing", targetMinutes: 10, tiers: R.tiers };
    const early = orderTiming(live, min(3) + 28_000);
    expect(formatClock(early.remainingMs)).toBe("06:32");
    const late = orderTiming(live, min(22));
    expect(formatClock(late.overdueMs)).toBe("12:00");
    expect(late.compensation).toBe(0);
    expect(late.accruing).toBe(400);
  });
});

describe("timing rules", () => {
  it("rejects invalid targets, levels and reply times", () => {
    expect(timingRulesError(R)).toBeNull();
    expect(timingRulesError({ ...R, targetMinutes: 0 })).toMatch(/Processing target/);
    expect(timingRulesError({ ...R, tiers: [{ afterMinutes: 10, points: 200 }, { afterMinutes: 5, points: 400 }] })).toMatch(/Overdue times/);
    expect(timingRulesError({ ...R, tiers: [{ afterMinutes: 5, points: 400 }, { afterMinutes: 10, points: 400 }] })).toMatch(/Compensation must increase/);
    expect(timingRulesError({ ...R, appReplySeconds: 2 })).toMatch(/App first reply/);
  });

  it("saving a change creates a new version with a history entry; saving nothing changes nothing", () => {
    const start = { version: 1, rules: R, history: [] };
    expect(applyRuleChange(start, R, "Admin One", 5)).toBe(start);
    const next = applyRuleChange(start, { ...R, targetMinutes: 12 }, "Admin One", 5);
    expect(next.version).toBe(2);
    expect(next.history[0]).toMatchObject({ version: 2, by: "Admin One", changes: ["Processing target: 10 → 12 minutes"] });
  });
});

describe("processing times report", () => {
  const now = 1_800_000_000_000;
  const rows = seedProcessingRecords(now).map((r) => processingRow(r, now));

  it("totals overdue and compensated orders separately", () => {
    const s = processingSummary(rows);
    expect(s.total).toBe(12);
    expect(s.overdue).toBe(8);
    expect(s.compensated).toBe(4);
    expect(s.totalCompensation).toBe(400 + 200 + 1000 + 600);
  });

  it("filters by agent, method, status and overdue", () => {
    expect(filterProcessingRows(rows, { method: "self" }).map((r) => r.orderId)).toEqual(["ORD-PT-1011", "ORD-PT-1005"]);
    expect(filterProcessingRows(rows, { agent: "Tunde Agent", overdueOnly: true }).map((r) => r.status)).toEqual(["failed", "success"]);
    expect(filterProcessingRows(rows, { status: "cancelled" })[0].creditStatus).toBe("not_eligible");
  });

  it("averages only an agent's finished orders and reports no data when there are none", () => {
    const avg = agentProcessingAverage(seedProcessingRecords(now), "Joy Agent", now);
    expect(avg).toEqual({ averageMs: min((8 + 15 + 12) / 3), orders: 3 });
    expect(agentProcessingAverage(seedProcessingRecords(now), "Nobody", now)).toBeNull();
  });
});

describe("agent response rounds", () => {
  const chat = (events: [ResponseConversation["events"][number]["from"], number][]): ResponseConversation => ({
    id: "C1", channel: "app", customer: "ABC123", agent: "Mike Agent", events: events.map(([from, at]) => ({ from, at: at * 1000, text: "" })),
  });

  it("groups customer messages into one round ended by the first human reply; automatic messages are ignored", () => {
    const rounds = responseRounds(chat([["system", 0], ["customer", 10], ["system", 11], ["customer", 20], ["agent", 40], ["agent", 50], ["customer", 100], ["agent", 131]]), 30, 1_000_000);
    expect(rounds.map((r) => [r.customerMessages, r.waitMs / 1000, r.breached])).toEqual([[2, 30, false], [1, 31, true]]);
  });

  it("an agent's opening message starts no round; the timer starts when the customer replies", () => {
    expect(responseRounds(chat([["agent", 0]]), 30, 500_000)).toEqual([]);
    expect(responseRounds(chat([["agent", 0], ["customer", 60]]), 30, 70_000)[0]).toMatchObject({ open: true, breached: false, waitMs: 10_000 });
  });

  it("unanswered rounds count as overdue-open, never in the average", () => {
    const rounds = [...responseRounds(chat([["customer", 0], ["agent", 20]]), 30, 500_000), ...responseRounds(chat([["customer", 0]]), 30, 500_000)];
    expect(responseSummary(rounds)).toEqual({ rounds: 2, answered: 1, averageMs: 20_000, breaches: 1, overdueOpen: 1 });
    expect(responseSummary([]).averageMs).toBeNull();
  });
});
