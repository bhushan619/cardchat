import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SellOrder from "@/components/customer/sell/SellOrder";
import { buildQuote, reviseQuote } from "@/lib/sellFlow";

afterEach(cleanup);
describe("Sell Card agent handoff", () => {
  const quote = buildQuote(0, 100, 1, 0);
  function setup(simulateChange = false) {
    const handoff = vi.fn();
    render(<SellOrder quote={quote} onQuote={vi.fn()} onBack={vi.fn()} onOrders={vi.fn()} onSubmit={handoff} simulateChange={simulateChange} onSimulationUsed={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Gift card code 1"), { target: { value: " CARD-CODE " } });
    expect(screen.getByRole("button", { name: "Confirm Sale" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Confirm the quote" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Sale" }));
    return handoff;
  }
  it("hands the confirmed quote and prepared codes to agent selection", () => {
    expect(setup()).toHaveBeenCalledExactlyOnceWith(quote, { photos: [], codes: ["CARD-CODE"] });
  });
  it("requires the changed quote to be confirmed before agent selection", () => {
    const handoff = setup(true);
    expect(handoff).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Sell" }));
    expect(handoff).toHaveBeenCalledExactlyOnceWith(reviseQuote(quote), { photos: [], codes: ["CARD-CODE"] });
  });
});