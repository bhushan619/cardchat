import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { OrderDetail } from "@/components/customer/v2/OrdersV2";
import CustomerMeV2 from "@/pages/customer/CustomerMeV2";
import { DEFAULT_TIMING_RULES } from "@/lib/orderTiming";
import type { OrderView } from "@/lib/customerOrders";

afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear(); });

function ChatProbe() {
  const state = useLocation().state as { supportAgent?: string; supportOrderId?: string } | null;
  return <><span data-testid="support-agent">{state?.supportAgent}</span><span data-testid="support-order">{state?.supportOrderId}</span></>;
}

function renderRoute(path: string, element: ReactNode) {
  render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path={path} element={element} />
    <Route path="/customer/chat" element={<ChatProbe />} />
  </Routes></MemoryRouter>);
}

const NOW = Date.parse("2026-12-31T08:56:00Z");
const ORDER: OrderView = {
  id: "ORD-SUPPORT-1", title: "Steam US", faceValue: "$200", rate: 600, rateUnit: "per $1",
  payout: 120000, status: "failed", placedAt: NOW - 60_000,
};

describe("Contact Support agent selection", () => {
  it.each(["failed", "order_processing"] as const)("opens the shared agent list for a %s order", (status) => {
    const order: OrderView = status === "order_processing"
      ? { ...ORDER, status, timing: { createdAt: NOW, status: "processing", targetMinutes: DEFAULT_TIMING_RULES.targetMinutes, tiers: DEFAULT_TIMING_RULES.tiers } }
      : ORDER;
    renderRoute("/customer/home-v2", <OrderDetail order={order} now={NOW} onBack={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Contact Support" }));
    const dialog = screen.getByRole("dialog", { name: "Contact Support" });
    expect(within(dialog).getByRole("button", { name: "Darwin Alston offline" })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Chat with Agent Shera" }));

    expect(screen.getByTestId("support-agent")).toHaveTextContent("Agent Shera");
    expect(screen.getByTestId("support-order")).toHaveTextContent(ORDER.id);
  });

  it("uses the same agent list from the V2 profile support icon", () => {
    renderRoute("/customer/me-v2", <CustomerMeV2 />);
    fireEvent.click(screen.getByRole("button", { name: "Contact support" }));
    const dialog = screen.getByRole("dialog", { name: "Contact Support" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Chat with Justin Hardin" }));
    expect(screen.getByTestId("support-agent")).toHaveTextContent("Justin Hardin");
    expect(screen.getByTestId("support-order")).toBeEmptyDOMElement();
  });
});
