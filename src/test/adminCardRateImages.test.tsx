import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminCardRateImages from "@/pages/admin/AdminCardRateImages";

vi.mock("@/components/admin/AdminLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/contexts/AdminRoleContext", () => ({ useAdminRole: () => ({ role: "super_admin" }) }));
afterEach(() => { cleanup(); localStorage.clear(); });
const open = (url = "/admin/card-rate-images") => render(<MemoryRouter initialEntries={[url]}><AdminCardRateImages /></MemoryRouter>);

describe("Card Rates Images admin controls", () => {
  it("paginates ten images and resets the page when searching", () => {
    open();
    const table = screen.getByRole("table", { name: "Card rate images" });
    expect(within(table).getAllByRole("row")).toHaveLength(11);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Card Type Name"), { target: { value: "Steam" } });
    fireEvent.click(screen.getByRole("button", { name: /^Search$/ }));
    expect(within(table).getByText("Steam")).toBeInTheDocument();
    expect(screen.getByLabelText("Page 1 of 1")).toBeInTheDocument();
  });
  it("does not allow saving incomplete mobile settings", () => {
    open();
    expect(screen.getByRole("button", { name: /^Save$/ })).toBeDisabled();
    expect(screen.getByLabelText("Currency")).toBeDisabled();
    expect(screen.getByLabelText("Card type")).toBeDisabled();
  });
  it("loads a valid saved card combination and graph preference", () => {
    localStorage.setItem("cardchat_card_rates_mobile_settings", JSON.stringify({ card: "iTunes US", currency: "USD", format: "Physical", graph: false }));
    open();
    expect(screen.getByLabelText("Gift card")).toHaveTextContent("iTunes US");
    expect(screen.getByRole("switch", { name: "Card Rates graph" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: /^Save$/ })).toBeEnabled();
  });
});