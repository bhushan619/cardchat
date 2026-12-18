import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import SellCalculator from "@/components/customer/sell/SellCalculator";
import { defaultSellQuote } from "@/lib/sellFlow";

afterEach(cleanup);
function Calculator() {
  const [quote, setQuote] = useState(defaultSellQuote);
  return <SellCalculator quote={quote} onQuote={setQuote} onBack={() => {}} onOrders={() => {}}
    onAgent={() => {}} onSell={() => {}} busy={false} simulateChange={false} onSimulateChange={() => {}} />;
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
});