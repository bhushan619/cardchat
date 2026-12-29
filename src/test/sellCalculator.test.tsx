import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SellCalculator from "@/components/customer/sell/SellCalculator";
import { buildQuote, defaultSellQuote } from "@/lib/sellFlow";
import { cardValues } from "@/lib/customerRateCatalog";
import { faceValueLabel } from "@/lib/cardCurrency";

afterEach(cleanup);
function Calculator({ onContactAgent = () => {} }: { onContactAgent?: (agent: string) => void }) {
  const [quote, setQuote] = useState(defaultSellQuote);
  return <SellCalculator quote={quote} onQuote={setQuote} onBack={() => {}} onOrders={() => {}}
    onAgent={() => {}} onContactAgent={onContactAgent} onSell={() => {}} busy={false} />;
}

describe("direct calculator amount entry", () => {
  it("applies a supported amount from the trends selector and recalculates the quote", () => {
    render(<Calculator />);
    const input = screen.getByRole("textbox", { name: "Your card value" });
    fireEvent.click(screen.getByRole("button", { name: "Choose amount range" }));
    fireEvent.click(screen.getByRole("radio", { name: "$50" }));
    expect(input).toHaveValue("100");
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue("50");
    expect(screen.getByText("35,050")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("keeps the quote unchanged when an amount selection is closed without applying", () => {
    render(<Calculator />);
    fireEvent.click(screen.getByRole("button", { name: "Choose amount range" }));
    fireEvent.click(screen.getByRole("radio", { name: "$50" }));
    fireEvent.click(screen.getByRole("button", { name: "Close selection" }));
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue("100");
    expect(screen.getByText("70,100")).toBeInTheDocument();
  });
  it("uses the selected card format's supported amounts and rate", () => {
    function ECodeCalculator() {
      const [quote, setQuote] = useState(() => buildQuote(1, 100, 1, 0));
      return <SellCalculator quote={quote} onQuote={setQuote} onBack={() => {}} onOrders={() => {}}
        onAgent={() => {}} onContactAgent={() => {}} onSell={() => {}} busy={false} />;
    }
    render(<ECodeCalculator />);
    fireEvent.click(screen.getByRole("button", { name: "Choose amount range" }));
    const values = cardValues("iTunes US", "USD", "E-Code");
    expect(screen.getAllByRole("radio").filter(r => r.closest('[aria-label="Choose amount range"]'))).toHaveLength(values.length);
    fireEvent.click(screen.getByRole("radio", { name: faceValueLabel("USD", values[0]) }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue(String(values[0]));
    expect(screen.getByText(buildQuote(1, values[0], 1, 0).total.toLocaleString())).toBeInTheDocument();
  });
  it("recalculates immediately from the textbox amount without confirmation", () => {
    render(<Calculator />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your card value" }), { target: { value: "125" } });
    expect(screen.getByText("87,625")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Your card value" }), { target: { value: "125.5" } });
    expect(screen.getByText("87,975.5")).toBeInTheDocument();
  });
  it("clears the estimate and sale actions when the amount is cleared", () => {
    render(<Calculator />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your card value" }), { target: { value: "" } });
    expect(screen.queryByText("70,100")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sell Now" })).not.toBeInTheDocument();
  });
  it("fills the textbox and recalculates when an amount shortcut is clicked", () => {
    render(<Calculator />);
    fireEvent.click(screen.getByRole("button", { name: /^50$/ }));
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue("50");
    expect(screen.getByText("35,050")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^1,000$/ }));
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue("1000");
    expect(screen.getByText("701,000")).toBeInTheDocument();
  });
  it("shows agents instead of a quote for Nordstrom and recovers when another card is chosen", () => {
    const onContactAgent = vi.fn();
    render(<Calculator onContactAgent={onContactAgent} />);
    fireEvent.click(screen.getByRole("button", { name: "Gift card" }));
    fireEvent.click(screen.getByRole("button", { name: /Nordstrom/ }));
    expect(screen.getByRole("button", { name: "Currency" })).toBeDisabled();
    expect(screen.getByRole("heading", { name: "Sorry, Nordstrom is unavailable" })).toBeVisible();
    expect(screen.getByText("Contact an agent")).toBeVisible();
    expect(screen.getByRole("button", { name: "Chat with Agent Shera" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Darwin Alston offline" })).toBeDisabled();
    for (const name of ["Agent Shera", "Justin Hardin", "Jamar Norton", "Darwin Alston"]) {
      expect(screen.getByText(name)).toBeVisible();
    }
    expect(screen.queryByRole("textbox", { name: "Your card value" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sell Now" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Chat with Agent Shera" }));
    expect(onContactAgent).toHaveBeenCalledWith("Agent Shera");
    fireEvent.click(screen.getByRole("button", { name: "Gift card" }));
    fireEvent.click(screen.getByRole("button", { name: /iTunes US/ }));
    expect(screen.getByRole("button", { name: "Currency" })).toBeEnabled();
    expect(screen.getByRole("textbox", { name: "Your card value" })).toHaveValue("100");
    expect(screen.getByText("70,100")).toBeInTheDocument();
  });
  it("does not show the prototype rate-change control", () => {
    render(<Calculator />);
    expect(screen.queryByRole("switch", { name: "Simulate a rate change" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Prototype:/)).not.toBeInTheDocument();
  });
});