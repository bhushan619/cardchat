import { describe, expect, it } from "vitest";
import {
  availableDirectTransferBalance,
  canCreateDirectTransfer,
  makeDirectTransfer,
  successfulOrdersForCustomer,
  validateDirectTransfer,
  type DirectTransfer,
} from "@/lib/directTransfers";
import { MAX_WITHDRAWAL, MIN_WITHDRAWAL } from "@/lib/withdrawalRules";

const order = {
  id: "ORD-SUCCESS-1",
  customer: "A7X3KP",
  status: "success",
  amount: 100,
  unitPrice: 680,
  cardType: "iTunes US",
};

const draft = {
  alias: "A7X3KP",
  amount: 20_000,
  pointsRate: 289,
  bankName: "GTBank",
  accountNumber: "0123456789",
  accountName: "AMARA OKAFOR",
  verified: true,
  orderId: order.id,
  reason: "",
};

const context = { balance: 100_000, eligibleOrderIds: [order.id] };

describe("direct customer transfers", () => {
  it("allows only Super Admins to create a transfer", () => {
    expect(canCreateDirectTransfer("super_admin")).toBe(true);
    for (const role of ["team_lead", "agent", "finance"]) {
      expect(canCreateDirectTransfer(role)).toBe(false);
    }
  });

  it("accepts a successful order link or a reason without an order", () => {
    expect(validateDirectTransfer(draft, context)).toBeNull();
    expect(validateDirectTransfer({ ...draft, orderId: null, reason: "Customer goodwill payment" }, context)).toBeNull();
    expect(validateDirectTransfer({ ...draft, orderId: null, reason: " " }, context)).toContain("reason");
  });

  it("requires a verified ten-digit bank account and recipient", () => {
    expect(validateDirectTransfer({ ...draft, accountNumber: "123" }, context)).toContain("10-digit");
    expect(validateDirectTransfer({ ...draft, verified: false }, context)).toContain("Verify");
    expect(validateDirectTransfer({ ...draft, accountName: "" }, context)).toContain("Recipient");
  });

  it("rejects an order that is not successful or belongs to another customer", () => {
    expect(validateDirectTransfer({ ...draft, orderId: "ORD-OTHER" }, context)).toContain("successful order");
    expect(successfulOrdersForCustomer([{ ...order, status: "in_trade" }, order], "A7X3KP")).toEqual([order]);
    expect(successfulOrdersForCustomer([order], "OTHER")).toEqual([]);
  });

  it("applies the existing withdrawal limits and available-balance check", () => {
    expect(validateDirectTransfer({ ...draft, amount: MIN_WITHDRAWAL - 1 }, context)).toContain("8,000");
    expect(validateDirectTransfer({ ...draft, amount: MAX_WITHDRAWAL + 1 }, { ...context, balance: 1_000_000 })).toContain("790,000");
    expect(validateDirectTransfer({ ...draft, amount: 100_001 }, context)).toContain("available wallet balance");
    expect(validateDirectTransfer({ ...draft, amount: MIN_WITHDRAWAL }, context)).toBeNull();
  });

  it("subtracts successful direct transfers from the customer's available balance", () => {
    const record: DirectTransfer = makeDirectTransfer(draft, "PalmPay 1", new Date("2026-12-28T10:00:00Z"));
    expect(availableDirectTransferBalance(100_000, [record], "A7X3KP")).toBe(80_000);
    expect(availableDirectTransferBalance(10_000, [record], "A7X3KP")).toBe(0);
    expect(availableDirectTransferBalance(100_000, [record], "OTHER")).toBe(100_000);
  });

  it("snapshots the optional order, reason, channel and bank details", () => {
    const record = makeDirectTransfer({ ...draft, orderId: null, reason: "Manual adjustment" }, "PalmPay 2", new Date("2026-12-28T10:00:00Z"));
    expect(record.orderId).toBeNull();
    expect(record.reason).toBe("Manual adjustment");
    expect(record.channel).toBe("PalmPay 2");
    expect(record.accountNumber).toBe("0123456789");
    expect(record.status).toBe("successful");
  });
});
