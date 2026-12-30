import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { assignedSalePlans, type SalePlan } from "@/lib/alertsSales";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { homeRates } from "@/components/customer/home/HomeRateParts";
import AssignedSalesPanel from "@/components/admin/AssignedSalesPanel";
const plan: SalePlan = { id: "one", customerAlias: CURRENT_CUSTOMER_ALIAS, mode: "target", rate: homeRates[0], amount: 50, target: 40000, agent: "Agent Shera", when: "2026-12-31T12:00", authorized: false, status: "waiting" };
afterEach(cleanup);
describe("assigned customer sales", () => {
  it("shows only the customer's plans assigned to the exact agent", () => {
    expect(assignedSalePlans([plan, { ...plan, id: "other-customer", customerAlias: "A7X3KP" }, { ...plan, id: "other-agent", agent: "Mike Agent" }], CURRENT_CUSTOMER_ALIAS, "Agent Shera")).toEqual([plan]);
  });
  it("does not give unassigned price alerts to agents", () => {
    expect(assignedSalePlans([{ ...plan, mode: "alert", agent: "" }], CURRENT_CUSTOMER_ALIAS, "Agent Shera")).toEqual([]);
    expect(assignedSalePlans([plan], CURRENT_CUSTOMER_ALIAS, "")).toEqual([]);
  });
  it("retains legacy plans on their original prototype account only", () => {
    const legacy = { ...plan, customerAlias: undefined };
    expect(assignedSalePlans([legacy], CURRENT_CUSTOMER_ALIAS, "Agent Shera")).toEqual([legacy]);
    expect(assignedSalePlans([legacy], "A7X3KP", "Agent Shera")).toEqual([]);
  });
  it("shows cancelled plans without authorizing or processing them", () => {
    render(<AssignedSalesPanel plans={[{ ...plan, status: "cancelled" }]} alias={CURRENT_CUSTOMER_ALIAS} agent="Agent Shera" />);
    fireEvent.click(screen.getByRole("button", { name: "Alerts & Sales · 1 assigned" }));
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText(/Authorization required/)).toBeInTheDocument();
    expect(screen.getByText(/No card details attached/)).toBeInTheDocument();
  });
});
