import { describe, expect, it } from "vitest";
import { customerDestination, customerRewardReturnTo, customerVersion } from "@/lib/customerNavigation";

describe("customer version navigation", () => {
  it("returns from the reward icon to the originating page with its filters and anchor", () => {
    const origin = "/customer/contacts?version=v2&status=busy#agents";
    expect(customerRewardReturnTo(origin, "/customer/home-v2")).toBe(origin);
  });
  it("uses Home for a direct reward visit or an unsafe return destination", () => {
    for (const value of [null, "https://example.com", "//example.com", "/admin", "/customer/reward-v2", "/customer/\\example.com"]) {
      expect(customerRewardReturnTo(value, "/customer/home-v2")).toBe("/customer/home-v2");
    }
  });
  it("keeps V1 destinations unchanged", () => {
    for (const to of ["/customer", "/customer/me", "/customer/ranking", "/customer/contacts"]) {
      expect(customerDestination(to, "v1")).toBe(to);
    }
  });
  it("uses the new home, Me and leaderboard for V2", () => {
    expect(customerDestination("/customer", "v2")).toBe("/customer/home-v2");
    expect(customerDestination("/customer/me", "v2")).toBe("/customer/me-v2");
    expect(customerDestination("/customer/ranking", "v2")).toBe("/customer/ranking-v2");
    expect(customerDestination("/customer/rewards", "v2")).toBe("/customer/reward-v2");
  });
  it("keeps the V2 identity through shared screens and their query parameters", () => {
    expect(customerDestination("/customer/chat?conversation=7#latest", "v2")).toBe("/customer/chat?conversation=7&version=v2#latest");
    expect(customerVersion("/customer/chat", "?version=v2")).toBe("v2");
    expect(customerDestination("/admin/login", "v2")).toBe("/admin/login");
  });
  it("opens shared account sections without replacing the V2 Me entrance", () => {
    expect(customerDestination("/customer/me", "v2", true)).toBe("/customer/me?version=v2");
    expect(customerDestination("/customer/me?shared=1", "v2")).toBe("/customer/me?shared=1&version=v2");
  });
  it("recognises direct V2 addresses without relying on stored state", () => {
    expect(customerVersion("/customer/home-v2")).toBe("v2");
    expect(customerVersion("/customer/sell-v2")).toBe("v2");
    expect(customerVersion("/customer")).toBe("v1");
  });

  it("keeps sign-in inside the chosen version", () => {
    expect(customerDestination("/customer/auth?step=welcome", "v2")).toBe("/customer/auth-v2?step=welcome");
    expect(customerDestination("/customer/auth", "v1")).toBe("/customer/auth");
    expect(customerVersion("/customer/auth-v2")).toBe("v2");
  });
});