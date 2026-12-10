import { describe, expect, it } from "vitest";
import { customerMatchesAgentAndTags, orderMatchesSource } from "@/lib/adminListFilters";

describe("admin list filters", () => {
  it("matches only the selected order source and defaults missing sources to In-App", () => {
    expect(orderMatchesSource("whatsapp", "whatsapp")).toBe(true);
    expect(orderMatchesSource("whatsapp", "in-app")).toBe(false);
    expect(orderMatchesSource(undefined, "in-app")).toBe(true);
    expect(orderMatchesSource("whatsapp", "all")).toBe(true);
  });

  it("combines agent and case-insensitive tag filters", () => {
    const customer = { agentName: "Mike Agent", tags: ["VIP", "Repeat"] };
    expect(customerMatchesAgentAndTags(customer, "Mike Agent", "vip")).toBe(true);
    expect(customerMatchesAgentAndTags(customer, "Tunde Agent", "VIP")).toBe(false);
    expect(customerMatchesAgentAndTags(customer, "Mike Agent", "Fraud risk")).toBe(false);
    expect(customerMatchesAgentAndTags(customer, "all", "all")).toBe(true);
  });

  it("supports the Unassigned agent option", () => {
    expect(customerMatchesAgentAndTags({ agentName: "Unassigned", tags: [] }, "Unassigned", "all")).toBe(true);
  });
});
