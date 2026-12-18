import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import SellCalculator from "@/components/customer/sell/SellCalculator";
import { defaultSellQuote } from "@/lib/sellFlow";

afterEach(cleanup);
function Calculator() {
  const [quote, setQuote] = useState(defaultSellQuote);
  return <SellCalculator quote={quote} onQuote={setQuote} onBack={() => {}} onOrders={() => {}}
    onAgent={() => {}} onSell={() => {}} busy={false} />;
}

describe("direct calculator amount entry", () => {
  it("recalculates immediately from the textbox amount without confirmation", () => {
    render(<Calculator />);
    fireEvent.change(screen.getByRole("textbox", { name: "Total card value" }), { target: { value: "125" } });
    expect(screen.getByText("87,625")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Total card value" }), { target: { value: "125.5" } });
    expect(screen.getByText("87,975.5")).toBeInTheDocument();
  });
  it("clears the estimate and sale actions when the amount is cleared", () => {
    render(<Calculator />);
    fireEvent.change(screen.getByRole("textbox", { name: "Total card value" }), { target: { value: "" } });
    expect(screen.queryByText("70,100")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sell Now" })).not.toBeInTheDocument();
  });
  it("fills the textbox and recalculates when an amount shortcut is clicked", () => {
    render(<Calculator />);
    fireEvent.click(screen.getByRole("button", { name: /^50$/ }));
    expect(screen.getByRole("textbox", { name: "Total card value" })).toHaveValue("50");
    expect(screen.getByText("35,050")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^1,000$/ }));
    expect(screen.getByRole("textbox", { name: "Total card value" })).toHaveValue("1000");
    expect(screen.getByText("701,000")).toBeInTheDocument();
  });
  it("does not show the prototype rate-change control", () => {
    render(<Calculator />);
    expect(screen.queryByRole("switch", { name: "Simulate a rate change" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Prototype:/)).not.toBeInTheDocument();
  });
});